import { eq } from "drizzle-orm";
import {
  db,
  goalSteps,
  goals,
  ledgerEntries,
  rewardExchanges,
  rewards,
  tasks,
  userSettings,
  users,
} from "@repo/database";
import { NotFoundError } from "@error";
import type { Notifications } from "@repo/schemas";
import type { HeroService } from "../hero/hero.service";
import type { TaskService } from "../task/task.service";

/** Настройки, экспорт и удаление данных аккаунта. */
export class SettingsService {
  constructor(
    private heroService: HeroService,
    private taskService: TaskService,
  ) {}

  async rename(userId: string, name: string) {
    const [updated] = await db
      .update(users)
      .set({ name })
      .where(eq(users.id, userId))
      .returning({ id: users.id });
    if (!updated) throw new NotFoundError("Пользователь не найден");
  }

  async notifications(userId: string): Promise<Notifications> {
    const [settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    if (!settings) throw new NotFoundError("Настройки не найдены");
    return {
      morning: settings.morning,
      morningTime: settings.morningTime,
      evening: settings.evening,
      eveningTime: settings.eveningTime,
    };
  }

  async saveNotifications(userId: string, payload: Notifications) {
    const [settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    if (!settings) throw new NotFoundError("Настройки не найдены");
    await db
      .update(userSettings)
      .set({
        morning: payload.morning,
        morningTime: payload.morningTime,
        evening: payload.evening,
        eveningTime: payload.eveningTime,
      })
      .where(eq(userSettings.id, settings.id));
  }

  async export(userId: string) {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!user) throw new NotFoundError("Пользователь не найден");
    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        heroId: user.heroId,
      },
      tasks: await db.select().from(tasks).where(eq(tasks.userId, userId)),
      goals: await db.select().from(goals).where(eq(goals.userId, userId)),
      goalSteps: await db
        .select()
        .from(goalSteps)
        .where(eq(goalSteps.userId, userId)),
      rewards: await db
        .select()
        .from(rewards)
        .where(eq(rewards.userId, userId)),
      exchanges: await db
        .select()
        .from(rewardExchanges)
        .where(eq(rewardExchanges.userId, userId)),
      ledger: await db
        .select()
        .from(ledgerEntries)
        .where(eq(ledgerEntries.userId, userId)),
      wallet: await this.taskService.wallet(userId),
      hero: await this.heroService.me(userId),
      notifications: await this.notifications(userId),
    };
  }

  async deleteAccount(userId: string) {
    await db.delete(users).where(eq(users.id, userId));
  }
}
