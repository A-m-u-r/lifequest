import { and, eq, sql } from "drizzle-orm";
import {
  db,
  goals,
  ledgerEntries,
  rewardExchanges,
  rewards,
  tasks,
  userSettings,
} from "@repo/database";
import { ConflictError, NotFoundError } from "@error";
import { localDate } from "@utils/date";
import type {
  TaskInput,
  TodayResponse,
  CompletionResponse,
} from "@repo/schemas";
import { HeroService, TASK_XP } from "../hero/hero.service";

const questKey = (id: string) => `task:${id}`;
const habitKey = (id: string, date: string) => `task:${id}:${date}`;

/** Дела, привычки и отметки выполнения на дату. */
export class TaskService {
  constructor(private heroService: HeroService) {}

  async list(userId: string, kind?: string, date?: string) {
    const rows = await db
      .select()
      .from(tasks)
      .where(
        and(
          eq(tasks.userId, userId),
          ...(kind ? [eq(tasks.kind, kind as "quest" | "habit")] : []),
        ),
      );
    return Promise.all(rows.map((row) => this.present(row, date)));
  }

  async get(userId: string, id: string, date?: string) {
    return await this.present(await this.owned(userId, id), date);
  }

  async create(userId: string, payload: TaskInput) {
    const goal = await this.ownedGoal(userId, payload.goalId);
    const [row] = await db
      .insert(tasks)
      .values({
        userId,
        title: payload.title,
        kind: payload.kind,
        difficulty: payload.difficulty,
        xpReward: payload.xpReward ?? null,
        sphereId: payload.sphereId || goal?.sphereId || null,
        goalId: goal?.id ?? null,
        templateId: payload.templateId,
        date: payload.date ?? null,
        weekdays: payload.weekdays ?? null,
      })
      .returning();
    if (!row) throw new ConflictError("Не удалось создать дело");
    return await this.present(row, payload.date);
  }

  async edit(userId: string, id: string, payload: TaskInput) {
    const previous = await this.owned(userId, id);
    const goalId =
      payload.goalId === undefined ? previous.goalId : payload.goalId;
    const goal = await this.ownedGoal(userId, goalId);
    const [row] = await db
      .update(tasks)
      .set({
        title: payload.title,
        kind: payload.kind,
        difficulty: payload.difficulty,
        xpReward: payload.xpReward ?? previous.xpReward,
        sphereId: payload.sphereId || goal?.sphereId || null,
        goalId: goal?.id ?? null,
        templateId: payload.templateId ?? null,
        date: payload.date ?? null,
        weekdays: payload.weekdays ?? null,
      })
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .returning();
    if (!row) throw new NotFoundError("Дело не найдено");
    if (previous.sphereId !== row.sphereId) {
      await db
        .update(ledgerEntries)
        .set({ sphereId: row.sphereId })
        .where(
          and(
            eq(ledgerEntries.userId, userId),
            eq(ledgerEntries.source, "task"),
            sql`(${ledgerEntries.entryKey} = ${questKey(id)} OR ${ledgerEntries.entryKey} LIKE ${`${habitKey(id, "%")}`})`,
          ),
        );
    }
    return await this.present(row, payload.date);
  }

  async remove(userId: string, id: string) {
    await this.owned(userId, id);
    await db
      .delete(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
    await db
      .delete(ledgerEntries)
      .where(
        and(
          eq(ledgerEntries.userId, userId),
          eq(ledgerEntries.source, "task"),
          sql`(${ledgerEntries.entryKey} = ${questKey(id)} OR ${ledgerEntries.entryKey} LIKE ${`${habitKey(id, "%")}`})`,
        ),
      );
  }

  async toggleDone(
    userId: string,
    id: string,
    done: boolean,
    dateParam?: string,
  ): Promise<CompletionResponse> {
    const date = dateParam ?? localDate();
    const task = await this.owned(userId, id);
    const key = task.kind === "habit" ? habitKey(id, date) : questKey(id);
    const xp = task.xpReward ?? TASK_XP[task.difficulty] ?? 20;
    const coins = Math.floor(xp / 2);

    const previousHero = await this.heroService.me(userId);

    const existing = await db
      .select()
      .from(ledgerEntries)
      .where(
        and(eq(ledgerEntries.userId, userId), eq(ledgerEntries.entryKey, key)),
      )
      .limit(1);

    if (done && !existing[0])
      await db.insert(ledgerEntries).values({
        userId,
        entryKey: key,
        source: "task",
        xp,
        coins,
        sphereId: task.sphereId ?? null,
        date,
      });
    if (!done && existing[0])
      await db
        .delete(ledgerEntries)
        .where(eq(ledgerEntries.id, existing[0].id));

    const hero = await this.heroService.me(
      userId,
      done && !existing[0] ? "happy" : undefined,
    );
    const leveled = done && !existing[0] && hero.level > previousHero.level;

    const items = await this.todayItems(userId, date);
    const allDone = items.length >= 3 && items.every((item) => item.done);
    const [settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);

    let dayComplete = false;
    if (
      done &&
      allDone &&
      settings &&
      !settings.celebratedDates?.includes(date)
    ) {
      dayComplete = true;
      await db
        .update(userSettings)
        .set({ celebratedDates: [...(settings.celebratedDates ?? []), date] })
        .where(eq(userSettings.id, settings.id));
    }

    const wallet = await this.wallet(userId);
    const [pinned] = await db
      .select()
      .from(rewards)
      .where(and(eq(rewards.userId, userId), eq(rewards.pinned, true)))
      .limit(1);

    return {
      task: await this.present(task, date),
      wallet,
      hero,
      levelUp: leveled ? { level: hero.level, xp, coins } : undefined,
      dayComplete,
      coinsToReward: pinned
        ? Math.max(0, pinned.cost - wallet.coins)
        : undefined,
    };
  }

  async today(userId: string, dateParam?: string): Promise<TodayResponse> {
    const date = dateParam ?? localDate();
    const items = await this.todayItems(userId, date);
    const [settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    const [pinned] = await db
      .select()
      .from(rewards)
      .where(and(eq(rewards.userId, userId), eq(rewards.pinned, true)))
      .limit(1);
    const wallet = await this.wallet(userId);

    return {
      items,
      doneCount: items.filter((item) => item.done).length,
      total: items.length,
      goalOfTheWeek: pinned
        ? { ...pinned, affordable: wallet.coins >= pinned.cost }
        : undefined,
      dailyTarget: settings?.reducedLoad ? 1 : undefined,
    };
  }

  private async todayItems(userId: string, date: string) {
    const rows = await db.select().from(tasks).where(eq(tasks.userId, userId));
    const weekdayOf = new Date(`${date}T12:00:00`).getDay();
    const presented = rows
      .filter((row) =>
        row.kind === "habit"
          ? (row.weekdays ?? []).includes(weekdayOf)
          : row.date === date,
      )
      .map((row) => this.present(row, date));
    return Promise.all(presented);
  }

  async wallet(userId: string) {
    const entries = await db
      .select()
      .from(ledgerEntries)
      .where(eq(ledgerEntries.userId, userId));
    const exchanges = await db
      .select()
      .from(rewardExchanges)
      .where(eq(rewardExchanges.userId, userId));
    const coins =
      entries.reduce((total, entry) => total + entry.coins, 0) -
      exchanges.reduce((total, exchange) => total + exchange.cost, 0);
    return { coins };
  }

  private async owned(userId: string, id: string) {
    const [row] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .limit(1);
    if (!row) throw new NotFoundError("Дело не найдено");
    return row;
  }

  private async ownedGoal(userId: string, id?: string | null) {
    if (!id) return undefined;
    const [goal] = await db
      .select()
      .from(goals)
      .where(and(eq(goals.id, id), eq(goals.userId, userId)))
      .limit(1);
    if (!goal) throw new NotFoundError("Цель не найдена");
    return goal;
  }

  private async present(row: typeof tasks.$inferSelect, date?: string) {
    const key =
      row.kind === "habit" && date ? habitKey(row.id, date) : questKey(row.id);
    const [entry] = await db
      .select()
      .from(ledgerEntries)
      .where(
        and(
          eq(ledgerEntries.userId, row.userId),
          eq(ledgerEntries.entryKey, key),
        ),
      )
      .limit(1);
    return {
      id: row.id,
      title: row.title,
      kind: row.kind,
      difficulty: row.difficulty,
      sphereId: row.sphereId ?? undefined,
      goalId: row.goalId ?? undefined,
      templateId: row.templateId ?? undefined,
      date: row.date ?? undefined,
      weekdays: row.weekdays ?? undefined,
      done: Boolean(entry),
      xpReward: row.xpReward ?? TASK_XP[row.difficulty] ?? 20,
    };
  }
}
