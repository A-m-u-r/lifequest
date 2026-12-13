import { beforeEach, describe, expect, it } from "vitest";
import { db, goals, ledgerEntries } from "@repo/database";
import { eq } from "drizzle-orm";
import { GoalService } from "@modules/goal/goal.service";
import { createUser, testHooks } from "../helpers";

testHooks();

const service = new GoalService();
let userId: string;

const makeGoal = async () => {
  const [row] = await db
    .insert(goals)
    .values({
      userId,
      title: "Цель",
      deadline: "2026-12-31",
      sphereId: "health",
      grandReward: "Отпуск",
    })
    .returning();
  if (!row) throw new Error("Не удалось создать цель");
  return row;
};

describe("goal steps (integration)", () => {
  beforeEach(async () => {
    const user = await createUser();
    userId = user.id;
  });

  it("create добавляет цель с прогрессом 0", async () => {
    const goal = await service.create(userId, {
      title: "Новая цель",
      deadline: "2026-12-31",
      sphereId: "study",
      grandReward: "Сертификат",
    });
    expect(goal.progress).toBe(0);
    expect(goal.steps).toEqual([]);
  });

  it("addStep увеличивает прогресс при выполнении шагов", async () => {
    const goal = await makeGoal();
    await service.addStep(userId, goal.id, { title: "Шаг 1", xpReward: 30 });
    await service.addStep(userId, goal.id, { title: "Шаг 2", xpReward: 30 });

    const listed = await service.list(userId);
    expect(listed[0]?.steps).toHaveLength(2);
    expect(listed[0]?.progress).toBe(0);

    // Находим шаг по title, т.к. addStep возвращает цель, а не шаг.
    const stepId = listed[0]?.steps[0]?.id;
    expect(stepId).toBeDefined();
    await service.setStepDone(userId, stepId!, true);

    const after = await service.get(userId, goal.id);
    expect(after.progress).toBe(50);
    const doneStep = after.steps.find((step) => step.id === stepId);
    expect(doneStep?.done).toBe(true);
  });

  it("завершение всех шагов даёт бонус цели (+50 XP / +25 монет)", async () => {
    const goal = await makeGoal();
    await service.addStep(userId, goal.id, {
      title: "Единственный шаг",
      xpReward: 10,
    });

    const listed = await service.list(userId);
    const firstStep = listed[0]?.steps[0];
    expect(firstStep).toBeDefined();
    await service.setStepDone(userId, firstStep!.id, true);

    const bonus = await db
      .select()
      .from(ledgerEntries)
      .where(eq(ledgerEntries.userId, userId));
    const goalBonus = bonus.find(
      (entry) => entry.entryKey === `goal:${goal.id}`,
    );
    expect(goalBonus?.xp).toBe(50);
    expect(goalBonus?.coins).toBe(25);

    const progress = await service.get(userId, goal.id);
    expect(progress.progress).toBe(100);
  });

  it("снятие шага отзывает бонус цели", async () => {
    const goal = await makeGoal();
    await service.addStep(userId, goal.id, { title: "Шаг", xpReward: 10 });
    const listed = await service.list(userId);
    const firstStep = listed[0]?.steps[0];
    expect(firstStep).toBeDefined();
    const stepId = firstStep!.id;

    await service.setStepDone(userId, stepId, true);
    await service.setStepDone(userId, stepId, false);

    const entries = await db
      .select()
      .from(ledgerEntries)
      .where(eq(ledgerEntries.userId, userId));
    expect(
      entries.find((entry) => entry.entryKey === `goal:${goal.id}`),
    ).toBeUndefined();
    expect(
      entries.find((entry) => entry.entryKey === `step:${stepId}`),
    ).toBeUndefined();

    const progress = await service.get(userId, goal.id);
    expect(progress.progress).toBe(0);
  });

  it("шаг чужого пользователя недоступен", async () => {
    const goal = await makeGoal();
    await service.addStep(userId, goal.id, { title: "Шаг", xpReward: 10 });
    const listed = await service.list(userId);
    const firstStep = listed[0]?.steps[0];
    expect(firstStep).toBeDefined();

    const other = await createUser();
    await expect(
      service.setStepDone(other.id, firstStep!.id, true),
    ).rejects.toThrow("Шаг не найден");
  });

  it("list возвращает пустой массив без целей", async () => {
    const other = await createUser();
    expect(await service.list(other.id)).toEqual([]);
  });
});
