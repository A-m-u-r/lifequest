import { and, eq } from "drizzle-orm";
import { db, goalSteps, goals, ledgerEntries } from "@repo/database";
import { NotFoundError } from "@error";
import { localDate } from "@utils/date";
import type { GoalInput, GoalResponse, StepInput } from "@repo/schemas";

const GOAL_COMPLETE_XP = 50;
const GOAL_COMPLETE_COINS = 25;

type GoalRow = typeof goals.$inferSelect;
type StepRow = typeof goalSteps.$inferSelect;

/** Долгосрочные цели и шаги: прогресс и награда за завершение. */
export class GoalService {
  async list(userId: string): Promise<GoalResponse[]> {
    const rows = await db.select().from(goals).where(eq(goals.userId, userId));
    return Promise.all(rows.map((row) => this.present(row)));
  }

  async get(userId: string, id: string): Promise<GoalResponse> {
    return this.present(await this.owned(userId, id));
  }

  async create(userId: string, payload: GoalInput): Promise<GoalResponse> {
    const [row] = await db
      .insert(goals)
      .values({
        userId,
        title: payload.title,
        deadline: payload.deadline,
        sphereId: payload.sphereId,
        grandReward: payload.grandReward,
      })
      .returning();
    if (!row) throw new NotFoundError("Цель не создана");
    return this.present(row);
  }

  async addStep(userId: string, goalId: string, payload: StepInput) {
    await this.owned(userId, goalId);
    await db.insert(goalSteps).values({
      goalId,
      userId,
      title: payload.title,
      xpReward: payload.xpReward,
    });
    await this.dropGoalBonus(userId, goalId);
    return this.present(await this.owned(userId, goalId));
  }

  async setStepDone(userId: string, stepId: string, done: boolean) {
    const [step] = await db
      .select()
      .from(goalSteps)
      .where(and(eq(goalSteps.id, stepId), eq(goalSteps.userId, userId)))
      .limit(1);
    if (!step) throw new NotFoundError("Шаг не найден");

    await db.update(goalSteps).set({ done }).where(eq(goalSteps.id, stepId));

    const key = `step:${stepId}`;
    if (done) {
      const [existing] = await db
        .select()
        .from(ledgerEntries)
        .where(
          and(
            eq(ledgerEntries.userId, userId),
            eq(ledgerEntries.entryKey, key),
          ),
        )
        .limit(1);
      if (!existing)
        await db.insert(ledgerEntries).values({
          userId,
          entryKey: key,
          source: "goal-step",
          xp: step.xpReward,
          coins: Math.floor(step.xpReward / 2),
          sphereId: null,
          date: localDate(),
        });
    } else
      await db
        .delete(ledgerEntries)
        .where(
          and(
            eq(ledgerEntries.userId, userId),
            eq(ledgerEntries.entryKey, key),
          ),
        );

    const goal = await this.owned(userId, step.goalId);
    const progress = await this.progress(goal.id);
    if (progress === 100) await this.grantGoalBonus(userId, goal);
    else await this.dropGoalBonus(userId, goal.id);
  }

  private async grantGoalBonus(userId: string, goal: GoalRow) {
    const key = `goal:${goal.id}`;
    const [existing] = await db
      .select()
      .from(ledgerEntries)
      .where(
        and(eq(ledgerEntries.userId, userId), eq(ledgerEntries.entryKey, key)),
      )
      .limit(1);
    if (existing) return;
    await db.insert(ledgerEntries).values({
      userId,
      entryKey: key,
      source: "goal",
      xp: GOAL_COMPLETE_XP,
      coins: GOAL_COMPLETE_COINS,
      sphereId: goal.sphereId,
      date: localDate(),
    });
  }

  private async dropGoalBonus(userId: string, goalId: string) {
    await db
      .delete(ledgerEntries)
      .where(
        and(
          eq(ledgerEntries.userId, userId),
          eq(ledgerEntries.entryKey, `goal:${goalId}`),
        ),
      );
  }

  private async progress(goalId: string): Promise<number> {
    const steps = await db
      .select()
      .from(goalSteps)
      .where(eq(goalSteps.goalId, goalId));
    if (!steps.length) return 0;
    return Math.round(
      (steps.filter((step) => step.done).length / steps.length) * 100,
    );
  }

  private async owned(userId: string, id: string): Promise<GoalRow> {
    const [row] = await db
      .select()
      .from(goals)
      .where(and(eq(goals.id, id), eq(goals.userId, userId)))
      .limit(1);
    if (!row) throw new NotFoundError("Цель не найдена");
    return row;
  }

  private async present(row: GoalRow): Promise<GoalResponse> {
    const steps = await db
      .select()
      .from(goalSteps)
      .where(eq(goalSteps.goalId, row.id));
    const progress = steps.length
      ? Math.round(
          (steps.filter((step) => step.done).length / steps.length) * 100,
        )
      : 0;
    return {
      id: row.id,
      title: row.title,
      deadline: row.deadline,
      sphereId: row.sphereId,
      grandReward: row.grandReward,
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
