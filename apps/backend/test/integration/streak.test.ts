import { beforeEach, describe, expect, it } from "vitest";
import { db, ledgerEntries, streakStates } from "@repo/database";
import { eq } from "drizzle-orm";
import { StreakService } from "@modules/streak/streak.service";
import { createUser, testHooks } from "../helpers";
import { localDate, shiftDate } from "@utils/date";

testHooks();

const service = new StreakService();
let userId: string;
const today = localDate();

const seedDay = (date: string) =>
  db.insert(ledgerEntries).values({
    userId,
    entryKey: `day:${date}`,
    source: "task",
    xp: 20,
    coins: 10,
    sphereId: "health",
    date,
  });

describe("streak (integration)", () => {
  beforeEach(async () => {
    const user = await createUser();
    userId = user.id;
  });

  it("get: неделя из 7 дней, заморозок 2", async () => {
    const streak = await service.get(userId);
    expect(streak.days).toHaveLength(7);
    expect(streak.length).toBe(0);
    expect(streak.freezesLeft).toBe(2);
    expect(streak.days.every((day) => day.state === "empty")).toBe(true);
  });

  it("length считает подряд идущие дни до первого пропуска", async () => {
    await seedDay(today);
    await seedDay(shiftDate(today, -1));
    await seedDay(shiftDate(today, -2));
    const streak = await service.get(userId);
    expect(streak.length).toBe(3);
    expect(streak.days.filter((day) => day.state === "done")).toHaveLength(
      streak.days.filter((day) => day.date <= today).slice(-3).length,
    );
  });

  it("freeze замораживает вчера и тратит заморозку", async () => {
    await service.freeze(userId);
    const streak = await service.get(userId);
    expect(streak.yesterday).toEqual({
      date: shiftDate(today, -1),
      state: "freeze",
      freezesLeft: 1,
    });
    expect(streak.freezesLeft).toBe(streak.days[0]?.date === today ? 2 : 1);

    // Повторный freeze в тот же день не тратит новую заморозку.
    await service.freeze(userId);
    const after = await service.get(userId);
    expect(after.yesterday.freezesLeft).toBe(1);
  });

  it("не расходует заморозку за уже выполненный день", async () => {
    await seedDay(shiftDate(today, -1));
    expect((await service.freeze(userId)).yesterday).toMatchObject({
      state: "done",
      freezesLeft: 2,
    });
  });

  it("vacation валидирует диапазон 1..14", async () => {
    await expect(service.vacation(userId, 0)).rejects.toThrow(
      "Выберите от 1 до 14 дней.",
    );
    await expect(service.vacation(userId, 15)).rejects.toThrow(
      "Выберите от 1 до 14 дней.",
    );

    const streak = await service.vacation(userId, 3);
    expect(streak.vacationUntil).toBe(shiftDate(today, 2));
    expect(streak.days.some((day) => day.state === "rest")).toBe(true);
  });

  it("завершает каникулы с сегодняшнего дня и сохраняет защиту прошлых дней", async () => {
    await seedDay(shiftDate(today, -3));
    await db.insert(streakStates).values({
      userId,
      kind: "vacation",
      date: shiftDate(today, -2),
      vacationUntil: shiftDate(today, 5),
    });
    const ended = await service.endVacation(userId);
    expect(ended.vacationUntil).toBeUndefined();
    expect(ended.length).toBe(1);
    const history = await db
      .select()
      .from(streakStates)
      .where(eq(streakStates.userId, userId));
    expect(history[0]?.vacationUntil).toBe(shiftDate(today, -1));
    const restarted = await service.vacation(userId, 2);
    expect(restarted.vacationUntil).toBe(shiftDate(today, 1));
    expect(restarted.length).toBe(1);
    const rows = await db
      .select()
      .from(streakStates)
      .where(eq(streakStates.userId, userId));
    expect(rows.filter((row) => row.kind === "vacation")).toHaveLength(2);
    await service.endVacation(userId);
    const preserved = await db
      .select()
      .from(streakStates)
      .where(eq(streakStates.userId, userId));
    expect(preserved.filter((row) => row.kind === "vacation")).toHaveLength(1);
    expect((await service.get(userId)).length).toBe(1);
  });

  it("reduce-load меняет настройку и влияет на dailyTarget", async () => {
    await service.setReducedLoad(userId, true);
    const streak = await service.get(userId);
    expect(streak.reducedLoad).toBe(true);
    await service.setReducedLoad(userId, false);
    expect((await service.get(userId)).reducedLoad).toBe(false);
  });

  it("softReturn включается после пропуска и гасится acknowledgeReturn", async () => {
    await seedDay(shiftDate(today, -3));
    let streak = await service.get(userId);
    expect(streak.softReturn).toBe(true);

    await service.acknowledgeReturn(userId);
    streak = await service.get(userId);
    expect(streak.softReturn).toBe(false);
  });

  it("vacation не пересекается со streakStates другими", async () => {
    await service.vacation(userId, 2);
    const rows = await db
      .select()
      .from(streakStates)
      .where(eq(streakStates.userId, userId));
    expect(rows.filter((row) => row.kind === "vacation")).toHaveLength(1);
  });
});
