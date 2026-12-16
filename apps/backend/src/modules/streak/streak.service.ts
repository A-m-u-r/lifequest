import { and, eq, gte, lt } from "drizzle-orm";
import { db, ledgerEntries, streakStates, userSettings } from "@repo/database";
import { BadRequestError, ConflictError } from "@error";
import { localDate, shiftDate, startOfWeek } from "@utils/date";
import type { StreakResponse } from "@repo/schemas";

type DayState = "done" | "freeze" | "rest" | "empty";

const FREEZE_LIMIT_PER_WEEK = 2;

/** Календарь ритма: стрик, заморозки, отпуск и мягкое возвращение. */
export class StreakService {
  async get(userId: string): Promise<StreakResponse> {
    const date = localDate();
    const entries = await db
      .select({ date: ledgerEntries.date })
      .from(ledgerEntries)
      .where(eq(ledgerEntries.userId, userId));
    const completed = new Set(entries.map((entry) => entry.date));

    const [settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    const states = await db
      .select()
      .from(streakStates)
      .where(eq(streakStates.userId, userId));

    const frozen = new Set(
      states.filter((row) => row.kind === "frozen").map((row) => row.date),
    );
    const vacations = states.filter((row) => row.kind === "vacation");
    const vacationUntil = vacations
      .filter(
        (row) =>
          row.date &&
          row.date <= date &&
          row.vacationUntil &&
          row.vacationUntil >= date,
      )
      .map((row) => row.vacationUntil!)
      .sort()
      .at(-1);

    const dayState = (day: string): DayState => {
      if (completed.has(day)) return "done";
      if (frozen.has(day)) return "freeze";
      if (
        vacations.some(
          (row) =>
            row.date &&
            row.vacationUntil &&
            day >= row.date &&
            day <= row.vacationUntil,
        )
      )
        return "rest";
      return "empty";
    };

    let length = 0;
    let cursor = dayState(date) === "empty" ? shiftDate(date, -1) : date;
    while (dayState(cursor) !== "empty") {
      if (dayState(cursor) === "done") length++;
      cursor = shiftDate(cursor, -1);
    }

    const weekStart = startOfWeek(date);
    const yesterday = shiftDate(date, -1);
    return {
      days: Array.from({ length: 7 }, (_, offset) => {
        const day = shiftDate(weekStart, offset) as string;
        return { date: day, state: dayState(day) };
      }),
      length,
      freezesLeft: Math.max(
        0,
        FREEZE_LIMIT_PER_WEEK -
          [...frozen].filter((day) => day !== null && day >= weekStart).length,
      ),
      vacationUntil,
      softReturn:
        dayState(yesterday) === "empty" &&
        entries.some((entry) => entry.date < yesterday) &&
        settings?.returnSeenDate !== date,
      reducedLoad: settings?.reducedLoad,
    };
  }

  async freeze(userId: string): Promise<StreakResponse> {
    const date = localDate();
    const yesterday = shiftDate(date, -1);
    const current = await this.get(userId);
    const already = await db
      .select()
      .from(streakStates)
      .where(
        and(
          eq(streakStates.userId, userId),
          eq(streakStates.kind, "frozen"),
          eq(streakStates.date, yesterday),
        ),
      )
      .limit(1);
    if (!already[0]) {
      if (current.freezesLeft === 0)
        throw new ConflictError("Заморозки закончились.");
      await db.insert(streakStates).values({
        userId,
        kind: "frozen",
        date: yesterday,
      });
    }
    return this.get(userId);
  }

  async vacation(userId: string, days: number): Promise<StreakResponse> {
    if (!Number.isInteger(days) || days < 1 || days > 14)
      throw new BadRequestError("Выберите от 1 до 14 дней.");
    const date = localDate();
    await this.endVacation(userId);
    await db.insert(streakStates).values({
      userId,
      kind: "vacation",
      date,
      vacationUntil: shiftDate(date, days - 1),
    });
    return this.get(userId);
  }

  async endVacation(userId: string): Promise<StreakResponse> {
    const date = localDate();
    await db.transaction(async (tx) => {
      await tx
        .delete(streakStates)
        .where(
          and(
            eq(streakStates.userId, userId),
            eq(streakStates.kind, "vacation"),
            eq(streakStates.date, date),
            gte(streakStates.vacationUntil, date),
          ),
        );
      await tx
        .update(streakStates)
        .set({ vacationUntil: shiftDate(date, -1) })
        .where(
          and(
            eq(streakStates.userId, userId),
            eq(streakStates.kind, "vacation"),
            lt(streakStates.date, date),
            gte(streakStates.vacationUntil, date),
          ),
        );
    });
    return this.get(userId);
  }

  async setReducedLoad(userId: string, reduced: boolean) {
    const [settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    if (!settings) throw new ConflictError("Настройки не найдены");
    await db
      .update(userSettings)
      .set({ reducedLoad: reduced })
      .where(eq(userSettings.id, settings.id));
  }

  async acknowledgeReturn(userId: string) {
    const [settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    if (!settings) throw new ConflictError("Настройки не найдены");
    await db
      .update(userSettings)
      .set({ returnSeenDate: localDate() })
      .where(eq(userSettings.id, settings.id));
  }
}
