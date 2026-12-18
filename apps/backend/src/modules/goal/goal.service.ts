import { createOnce } from "../create-once";
import {
  withAccount,
  checkBalance,
  type Connection,
} from "../account-transaction";
import { and, eq, inArray } from "drizzle-orm";
import { db, goalSteps, goals, ledgerEntries, tasks } from "@repo/database";
import { NotFoundError } from "@error";
import { localDate } from "@utils/date";
import type { GoalInput, GoalResponse, StepInput } from "@repo/schemas";
import type { AiGoalPlan } from "@repo/schemas";

const GOAL_COMPLETE_XP = 50;
const GOAL_COMPLETE_COINS = 25;

type GoalRow = typeof goals.$inferSelect;
type StepRow = typeof goalSteps.$inferSelect;

/** Долгосрочные цели и шаги: прогресс и награда за завершение. */
export class GoalService {
  private readonly schedule = {
    daily: [1, 2, 3, 4, 5, 6, 0],
    weekdays: [1, 2, 3, 4, 5],
    three_per_week: [1, 3, 5],
    weekly: [1],
  };
  async list(userId: string): Promise<GoalResponse[]> {
    const rows = await db.select().from(goals).where(eq(goals.userId, userId));
    if (!rows.length) return [];
    const steps = await db
      .select()
      .from(goalSteps)
      .where(eq(goalSteps.userId, userId));
    const groups = new Map<string, StepRow[]>();
    for (const step of steps) {
      const group = groups.get(step.goalId) ?? [];
      group.push(step);
      groups.set(step.goalId, group);
    }
    return rows.map((row) => this.view(row, groups.get(row.id) ?? []));
  }

  async get(userId: string, id: string): Promise<GoalResponse> {
    return this.present(await this.owned(userId, id));
  }

  async create(
    userId: string,
    payload: GoalInput,
    key?: string,
  ): Promise<GoalResponse> {
    const id = await createOnce(userId, key, "goal", payload, async (db) => {
      const [row] = await db
        .insert(goals)
        .values({
          userId,
          title: payload.title,
          deadline: payload.deadline ?? null,
          sphereId: payload.sphereId,
          grandReward: payload.grandReward ?? null,
        })
        .returning();
      if (!row) throw new NotFoundError("Цель не создана");
      return row.id;
    });
    return this.get(userId, id);
  }

  async createWithPlan(
    userId: string,
    payload: GoalInput & { plan: AiGoalPlan },
    key?: string,
  ): Promise<GoalResponse> {
    const goalId = await createOnce(
      userId,
      key,
      "goal-plan",
      payload,
      async (tx) => {
        const [goal] = await tx
          .insert(goals)
          .values({
            userId,
            title: payload.title,
            deadline: payload.deadline ?? null,
            sphereId: payload.sphereId,
            grandReward: payload.grandReward ?? null,
          })
          .returning();
        if (!goal) throw new NotFoundError("Цель не создана");
        if (payload.plan.steps.length)
          await tx.insert(goalSteps).values(
            payload.plan.steps.map((step) => ({
              userId,
              goalId: goal.id,
              title: step.title,
              xpReward: step.xpReward,
            })),
          );
        if (payload.plan.habits.length)
          await tx.insert(tasks).values(
            payload.plan.habits.map((habit) => ({
              userId,
              goalId: goal.id,
              sphereId: goal.sphereId,
              title: habit.title,
              kind: "habit" as const,
              difficulty: habit.difficulty,
              xpReward: habit.xpReward,
              weekdays: this.schedule[habit.frequency],
            })),
          );
        return goal.id;
      },
    );
    return this.get(userId, goalId);
  }

  async addPlan(
    userId: string,
    id: string,
    plan: AiGoalPlan,
    key?: string,
  ): Promise<GoalResponse> {
    await createOnce(userId, key, "plan", { id, plan }, async (tx) => {
      const goal = await this.owned(userId, id, tx);
      if (plan.steps.length) {
        await tx.insert(goalSteps).values(
          plan.steps.map((step) => ({
            userId,
            goalId: id,
            title: step.title,
            xpReward: step.xpReward,
          })),
        );
        await this.dropGoalBonus(userId, id, tx);
      }
      if (plan.habits.length)
        await tx.insert(tasks).values(
          plan.habits.map((habit) => ({
            userId,
            goalId: id,
            sphereId: goal.sphereId,
            title: habit.title,
            kind: "habit" as const,
            difficulty: habit.difficulty,
            xpReward: habit.xpReward,
            weekdays: this.schedule[habit.frequency],
          })),
        );
      return id;
    });
    return this.get(userId, id);
  }

  async edit(
    userId: string,
    id: string,
    payload: GoalInput,
  ): Promise<GoalResponse> {
    await withAccount(userId, async (tx) => {
      const previous = await this.owned(userId, id, tx);
      const [updated] = await tx
        .update(goals)
        .set({
          title: payload.title,
          deadline: payload.deadline ?? null,
          sphereId: payload.sphereId,
          grandReward: payload.grandReward ?? null,
        })
        .where(and(eq(goals.id, id), eq(goals.userId, userId)))
        .returning();
      if (!updated) throw new NotFoundError("Цель не найдена");
      if (previous.sphereId !== updated.sphereId) {
        const steps = await tx
          .select({ id: goalSteps.id })
          .from(goalSteps)
          .where(and(eq(goalSteps.goalId, id), eq(goalSteps.userId, userId)));
        const keys = [`goal:${id}`, ...steps.map((step) => `step:${step.id}`)];
        await tx
          .update(ledgerEntries)
          .set({ sphereId: updated.sphereId })
          .where(
            and(
              eq(ledgerEntries.userId, userId),
              inArray(ledgerEntries.entryKey, keys),
            ),
          );
      }
    });
    return this.get(userId, id);
  }

  async remove(userId: string, id: string): Promise<void> {
    await withAccount(userId, async (tx) => {
      await this.owned(userId, id, tx);
      await tx
        .delete(goals)
        .where(and(eq(goals.id, id), eq(goals.userId, userId)));
    });
  }

  async addStep(
    userId: string,
    goalId: string,
    payload: StepInput,
    key?: string,
  ) {
    await createOnce(userId, key, "step", { goalId, payload }, async (tx) => {
      await this.owned(userId, goalId, tx);
      await tx.insert(goalSteps).values({
        goalId,
        userId,
        title: payload.title,
        xpReward: payload.xpReward,
      });
      await this.dropGoalBonus(userId, goalId, tx);
      return goalId;
    });
    return this.get(userId, goalId);
  }

  async setStepDone(userId: string, stepId: string, done: boolean) {
    await withAccount(userId, async (tx) => {
      const [step] = await tx
        .update(goalSteps)
        .set({ done })
        .where(and(eq(goalSteps.id, stepId), eq(goalSteps.userId, userId)))
        .returning();
      if (!step) throw new NotFoundError("Шаг не найден");
      const goal = await this.owned(userId, step.goalId, tx);
      const key = `step:${stepId}`;
      const base = { userId, sphereId: goal.sphereId, date: localDate() };
      if (done)
        await tx
          .insert(ledgerEntries)
          .values({
            ...base,
            entryKey: key,
            source: "goal-step",
            xp: step.xpReward,
            coins: Math.floor(step.xpReward / 2),
          })
          .onConflictDoNothing();
      else
        await tx
          .delete(ledgerEntries)
          .where(
            and(
              eq(ledgerEntries.userId, userId),
              eq(ledgerEntries.entryKey, key),
            ),
          );
      const [open] = await tx
        .select({ id: goalSteps.id })
        .from(goalSteps)
        .where(and(eq(goalSteps.goalId, goal.id), eq(goalSteps.done, false)))
        .limit(1);
      if (!open)
        await tx
          .insert(ledgerEntries)
          .values({
            ...base,
            entryKey: `goal:${goal.id}`,
            source: "goal",
            xp: GOAL_COMPLETE_XP,
            coins: GOAL_COMPLETE_COINS,
          })
          .onConflictDoNothing();
      else await this.dropGoalBonus(userId, goal.id, tx);
    });
  }

  private async dropGoalBonus(userId: string, goalId: string, tx: Connection) {
    await tx
      .delete(ledgerEntries)
      .where(
        and(
          eq(ledgerEntries.userId, userId),
          eq(ledgerEntries.entryKey, `goal:${goalId}`),
        ),
      );
    await checkBalance(userId, tx);
  }

  private async owned(
    userId: string,
    id: string,
    conn: Connection = db,
  ): Promise<GoalRow> {
    const [row] = await conn
      .select()
      .from(goals)
      .where(and(eq(goals.id, id), eq(goals.userId, userId)))
      .limit(1);
    if (!row) throw new NotFoundError("Цель не найдена");
    return row;
  }

  private async present(
    row: GoalRow,
    conn: Connection = db,
  ): Promise<GoalResponse> {
    const steps = await conn
      .select()
      .from(goalSteps)
      .where(eq(goalSteps.goalId, row.id));
    return this.view(row, steps);
  }
  private view(row: GoalRow, steps: StepRow[]): GoalResponse {
    const completed = steps.filter((step) => step.done).length;
    const progress = !steps.length
      ? 0
      : completed === steps.length
        ? 100
        : Math.min(99, Math.round((100 * completed) / steps.length));
    return {
      id: row.id,
      title: row.title,
      deadline: row.deadline ?? undefined,
      sphereId: row.sphereId,
      grandReward: row.grandReward ?? undefined,
      progress,
      steps: steps.map((step: StepRow) => ({
        id: step.id,
        title: step.title,
        xpReward: step.xpReward,
        done: step.done,
      })),
    };
  }
}
