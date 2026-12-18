import type { Connection } from "../account-transaction";
import { eq, sql } from "drizzle-orm";
import { db, heroes, ledgerEntries, users } from "@repo/database";
import { NotFoundError } from "@error";
import { localDate, shiftDate, startOfWeek, weekday } from "@utils/date";
import type { HeroResponse } from "@repo/schemas";

export const LEVEL_SIZE = 100;
export const TASK_XP: Record<string, number> = {
  easy: 20,
  medium: 40,
  hard: 50,
};

type HeroState = HeroResponse["state"];
type HeroId = "NOIR" | "ZEFIR" | "OWL";

const quotes: Record<HeroId, Record<HeroState, string>> = {
  NOIR: {
    idle: "Небольшой шаг тоже ведёт вперёд.",
    happy: "Хорошая работа. Можно выдохнуть.",
    level_up: "Новый уровень. Так держать.",
    support: "Начнём снова с малого.",
    sleep: "Передохнём немного.",
  },
  OWL: {
    idle: "Начнём с одного понятного шага.",
    happy: "Ещё один шаг выполнен.",
    level_up: "План работает. Мы на новом уровне!",
    support: "Выберем следующий посильный шаг.",
    sleep: "План подождёт до возвращения.",
  },
  ZEFIR: {
    idle: "Ну что, двигаемся?",
    happy: "Ура! Один квест закрыт!",
    level_up: "Ура, новый уровень!",
    support: "Здорово, что ты вернулся!",
    sleep: "Набираемся сил!",
  },
};

const statLabels: { label: string; sphereId: string }[] = [
  { label: "Здоровье", sphereId: "health" },
  { label: "Интеллект", sphereId: "study" },
  { label: "Дисциплина", sphereId: "work" },
  { label: "Финансы", sphereId: "finance" },
  { label: "Отдых", sphereId: "rest" },
  { label: "Саморазвитие", sphereId: "growth" },
];

/** Профиль героя: уровень, XP, характеристики, реакция и цитата. */
export class HeroService {
  async me(
    userId: string,
    state?: HeroState,
    conn: Connection = db,
    earned = 0,
  ): Promise<HeroResponse> {
    const [user] = await conn
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!user) throw new NotFoundError("Пользователь не найден");

    const [hero] = await conn
      .select()
      .from(heroes)
      .where(eq(heroes.id, user.heroId ?? "NOIR"))
      .limit(1);
    if (!hero) throw new NotFoundError("Герой не найден");

    const date = localDate();
    const week = sql`${ledgerEntries.date} between ${startOfWeek(date)} and ${date}`;
    const totals = await conn
      .select({
        sphere: ledgerEntries.sphereId,
        total: sql<number>`sum(xp)`.mapWith(Number),
        weekly: sql<number>`coalesce(sum(xp) filter (where ${week}),0)`.mapWith(
          Number,
        ),
        completed:
          sql<number>`count(*) filter (where ${week} and source='task')`.mapWith(
            Number,
          ),
        days: sql<string[]>`array_agg(distinct date) filter (where ${week})`,
        last: sql<string>`max(date)`,
      })
      .from(ledgerEntries)
      .where(eq(ledgerEntries.userId, userId))
      .groupBy(ledgerEntries.sphereId);
    const xp = totals.reduce((n, t) => n + t.total, 0);
    const activeDays = new Set(totals.flatMap((t) => t.days ?? [])).size;
    const last = totals
      .map((t) => t.last)
      .sort()
      .at(-1);
    const leveled =
      Math.floor(xp / LEVEL_SIZE) > Math.floor((xp - earned) / LEVEL_SIZE);
    const reaction: HeroState = leveled
      ? "level_up"
      : (state ??
        (last && last <= shiftDate(date, -7)
          ? "sleep"
          : last && last < shiftDate(date, -1)
            ? "support"
            : "idle"));

    return {
      id: hero.id,
      name: hero.name,
      icon: hero.icon,
      description: hero.description,
      level: Math.floor(xp / LEVEL_SIZE) + 1,
      xp: xp % LEVEL_SIZE,
      xpToNext: LEVEL_SIZE,
      state: reaction,
      quote: quotes[user.heroId ?? "NOIR"][reaction],
      stats: statLabels.map(({ label, sphereId }) => {
        const value = totals.find((t) => t.sphere === sphereId)?.total ?? 0;
        return {
          label,
          value,
          max: Math.max(100, Math.ceil(value / 100) * 100),
        };
      }),
      weekly: {
        completed: totals.reduce((n, t) => n + t.completed, 0),
        regularity: Math.round(
          (activeDays / (((weekday(date) + 6) % 7) + 1)) * 100,
        ),
        xp: totals.reduce((n, t) => n + t.weekly, 0),
      },
    };
  }

  async select(userId: string, heroId: HeroId): Promise<void> {
    const [hero] = await db
      .select()
      .from(heroes)
      .where(eq(heroes.id, heroId))
      .limit(1);
    if (!hero) throw new NotFoundError("Герой не найден");
    await db.update(users).set({ heroId }).where(eq(users.id, userId));
  }
}
