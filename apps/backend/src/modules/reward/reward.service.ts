import { createOnce } from "../create-once";
import { balance, withAccount } from "../account-transaction";
import { and, desc, eq } from "drizzle-orm";
import { db, rewardExchanges, rewards } from "@repo/database";
import { ConflictError, NotFoundError } from "@error";
import { localDate } from "@utils/date";
import type { ClaimResponse, RewardInput, RewardResponse } from "@repo/schemas";
import type { TaskService } from "../task/task.service";

/** Магазин личных наград: создание, список и обмен монет. */
export class RewardService {
  constructor(private taskService: TaskService) {}

  async list(userId: string): Promise<RewardResponse[]> {
    const rows = await db
      .select()
      .from(rewards)
      .where(eq(rewards.userId, userId));
    const { coins } = await this.taskService.wallet(userId);
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      icon: row.icon,
      cost: row.cost,
      pinned: row.pinned,
      description: row.description ?? undefined,
      affordable: coins >= row.cost,
    }));
  }

  async create(userId: string, payload: RewardInput, key?: string) {
    return createOnce(userId, key, "reward", payload, async (db) => {
      if (payload.pinned)
        await db
          .update(rewards)
          .set({ pinned: false })
          .where(eq(rewards.userId, userId));
      const [row] = await db
        .insert(rewards)
        .values({
          userId,
          title: payload.title,
          icon: payload.icon,
          cost: payload.cost,
          pinned: payload.pinned,
          description: payload.description ?? null,
        })
        .returning({ id: rewards.id });
      return row!.id;
    });
  }

  async history(userId: string) {
    return db
      .select()
      .from(rewardExchanges)
      .where(eq(rewardExchanges.userId, userId))
      .orderBy(desc(rewardExchanges.createdAt));
  }

  async claim(
    userId: string,
    rewardId: string,
    exchangeId: string,
  ): Promise<ClaimResponse> {
    return withAccount(userId, async (tx) => {
      const conflict = () =>
        new ConflictError("Ключ уже использован для другой операции.");
      const [prior] = await tx
        .select()
        .from(rewardExchanges)
        .where(eq(rewardExchanges.id, exchangeId));
      if (prior && (prior.userId !== userId || prior.rewardId !== rewardId))
        throw conflict();
      let record = prior;
      if (!record) {
        const [reward] = await tx
          .select()
          .from(rewards)
          .where(and(eq(rewards.id, rewardId), eq(rewards.userId, userId)));
        if (!reward) throw new NotFoundError("Награда не найдена");
        if ((await balance(userId, tx)).coins < reward.cost)
          throw new ConflictError("Недостаточно монет для обмена.");
        [record] = await tx
          .insert(rewardExchanges)
          .values({
            id: exchangeId,
            userId,
            rewardId,
            title: reward.title,
            cost: reward.cost,
            date: localDate(),
          })
          .onConflictDoNothing()
          .returning();
        if (!record) throw conflict();
      }
      const { id, title, cost, date } = record;
      return {
        coupon: { id, title, cost, date },
        wallet: await balance(userId, tx),
      };
    });
  }
}
