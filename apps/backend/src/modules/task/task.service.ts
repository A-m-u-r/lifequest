import { createOnce } from "../create-once";
import {
  balance,
  checkBalance,
  withAccount,
  type Connection,
} from "../account-transaction";
import { and, eq, sql, inArray, or } from "drizzle-orm";
import {
  db,
  goals,
  ledgerEntries,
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
    return this.presentMany(rows, date ?? localDate(), db);
  }

  async get(userId: string, id: string, date?: string) {
    return await this.present(await this.owned(userId, id), date);
  }

  async create(userId: string, payload: TaskInput, key?: string) {
    const id = await createOnce(userId, key, "task", payload, async (db) => {
      const goal = await this.ownedGoal(userId, payload.goalId, db);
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
      return row.id;
    });
    return this.get(userId, id, payload.date);
  }

  async edit(userId: string, id: string, payload: TaskInput) {
    return withAccount(userId, async (db) => {
      const previous = await this.owned(userId, id, db);
      if (previous.kind !== payload.kind) {
        const [entry] = await db
          .select({ id: ledgerEntries.id })
          .from(ledgerEntries)
          .where(
            and(
              eq(ledgerEntries.userId, userId),
              sql`split_part(${ledgerEntries.entryKey},':',2)=${id}`,
            ),
          )
          .limit(1);
        if (entry)
          throw new ConflictError(
            "Нельзя менять тип дела с историей выполнений.",
          );
      }
      const goalId =
        payload.goalId === undefined ? previous.goalId : payload.goalId;
      const goal = await this.ownedGoal(userId, goalId, db);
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
      return await this.present(row, payload.date, db);
    });
  }

  async remove(userId: string, id: string) {
    await withAccount(userId, async (tx) => {
      const [deleted] = await tx
        .delete(tasks)
        .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
        .returning();
      if (!deleted) throw new NotFoundError("Дело не найдено");
    });
  }

  async toggleDone(
    userId: string,
    id: string,
    done: boolean,
    dateParam?: string,
  ): Promise<CompletionResponse> {
    return withAccount(userId, async (db) => {
      const date = dateParam ?? localDate();
      const task = await this.owned(userId, id, db);
      const key = task.kind === "habit" ? habitKey(id, date) : questKey(id);
      const xp = task.xpReward ?? TASK_XP[task.difficulty] ?? 20;
      const coins = Math.floor(xp / 2);

      const [added] = done
        ? await db
            .insert(ledgerEntries)
            .values({
              userId,
              entryKey: key,
              source: "task",
              xp,
              coins,
              sphereId: task.sphereId,
              date,
            })
            .onConflictDoNothing()
            .returning({ id: ledgerEntries.id })
        : [];
      if (
        added &&
        (date > localDate() ||
          (task.kind === "habit"
            ? !task.weekdays?.includes(new Date(date + "T12:00:00").getDay())
            : task.date && task.date > date))
      )
        throw new ConflictError(
          "Выбери запланированный день не позднее сегодняшнего.",
        );
      if (!done) {
        const removed = await db
          .delete(ledgerEntries)
          .where(
            and(
              eq(ledgerEntries.userId, userId),
              eq(ledgerEntries.entryKey, key),
            ),
          )
          .returning();
        if (removed.length) await checkBalance(userId, db);
      }
      const hero = await this.heroService.me(
        userId,
        added ? "happy" : undefined,
        db,
        added ? xp : 0,
      );
      const leveled = hero.state === "level_up";
      const items = await this.todayItems(userId, date, db);
      const allDone = items.length >= 3 && items.every((item) => item.done);
      const [settings] = await db
        .select()
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1);

      let dayComplete = false;
      if (
        added &&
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

      const wallet = await balance(userId, db);
      const [pinned] = await db
        .select()
        .from(rewards)
        .where(and(eq(rewards.userId, userId), eq(rewards.pinned, true)))
        .limit(1);

      return {
        task: this.view(task, done),
        earned: added ? { xp, coins } : undefined,
        wallet,
        hero,
        levelUp: leveled ? { level: hero.level, xp, coins } : undefined,
        dayComplete,
        coinsToReward: pinned
          ? Math.max(0, pinned.cost - wallet.coins)
          : undefined,
      };
    });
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

  private async todayItems(
    userId: string,
    date: string,
    conn: Connection = db,
  ) {
    const day = new Date(date + "T12:00:00").getDay();
    const rows = await conn
      .select()
      .from(tasks)
      .where(
        and(
          eq(tasks.userId, userId),
          or(
            and(eq(tasks.kind, "quest"), eq(tasks.date, date)),
            and(eq(tasks.kind, "habit"), sql`${day} = ANY(${tasks.weekdays})`),
          ),
        ),
      );
    return this.presentMany(rows, date, conn);
  }

  wallet(userId: string) {
    return balance(userId);
  }

  private async owned(userId: string, id: string, conn: Connection = db) {
    const [row] = await conn
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .limit(1);
    if (!row) throw new NotFoundError("Дело не найдено");
    return row;
  }

  private async ownedGoal(
    userId: string,
    id?: string | null,
    conn: Connection = db,
  ) {
    if (!id) return undefined;
    const [goal] = await conn
      .select()
      .from(goals)
      .where(and(eq(goals.id, id), eq(goals.userId, userId)))
      .limit(1);
    if (!goal) throw new NotFoundError("Цель не найдена");
    return goal;
  }

  private async presentMany(
    rows: (typeof tasks.$inferSelect)[],
    date: string,
    conn: Connection,
  ) {
    if (!rows[0]) return [];
    const keys = rows.map((row) =>
      row.kind === "habit" ? habitKey(row.id, date) : questKey(row.id),
    );
    const entries = await conn
      .select({ key: ledgerEntries.entryKey })
      .from(ledgerEntries)
      .where(
        and(
          eq(ledgerEntries.userId, rows[0].userId),
          inArray(ledgerEntries.entryKey, keys),
        ),
      );
    const done = new Set(entries.map((entry) => entry.key));
    return rows.map((row, i) => this.view(row, done.has(keys[i]!)));
  }

  private async present(
    row: typeof tasks.$inferSelect,
    date = localDate(),
    conn: Connection = db,
  ) {
    return (await this.presentMany([row], date, conn))[0]!;
  }

  private view(row: typeof tasks.$inferSelect, done: boolean) {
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
      done,
      xpReward: row.xpReward ?? TASK_XP[row.difficulty] ?? 20,
    };
  }
}
