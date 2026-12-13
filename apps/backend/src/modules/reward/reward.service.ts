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

  async create(userId: string, payload: RewardInput) {
    if (payload.pinned)
      await db
        .update(rewards)
        .set({ pinned: false })
        .where(eq(rewards.userId, userId));
    await db.insert(rewards).values({
      userId,
      title: payload.title,
      icon: payload.icon,
      cost: payload.cost,
      pinned: payload.pinned,
      description: payload.description ?? null,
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
    const [prior] = await db
      .select()
      .from(rewardExchanges)
      .where(eq(rewardExchanges.id, exchangeId))
      .limit(1);
    if (prior)
      return {
        coupon: {
          id: prior.id,
          title: prior.title,
          cost: prior.cost,
          date: prior.date,
        },
        wallet: await this.taskService.wallet(userId),
      };

    const [reward] = await db
      .select()
      .from(rewards)
      .where(and(eq(rewards.id, rewardId), eq(rewards.userId, userId)))
      .limit(1);
    if (!reward) throw new NotFoundError("Награда не найдена");

    const { coins } = await this.taskService.wallet(userId);
    if (coins < reward.cost)
      throw new ConflictError("Недостаточно монет для обмена.");

    await db.insert(rewardExchanges).values({
      id: exchangeId,
      userId,
      rewardId: reward.id,
      title: reward.title,
      cost: reward.cost,
      date: localDate(),
    });

    return {
      coupon: {
        id: exchangeId,
        title: reward.title,
        cost: reward.cost,
        date: localDate(),
      },
      wallet: await this.taskService.wallet(userId),
    };
  }
}
