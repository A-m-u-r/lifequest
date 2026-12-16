import { eq } from "drizzle-orm";
import { db, heroes, ledgerEntries, users } from "@repo/database";
import { NotFoundError } from "@error";
import { localDate, startOfWeek, weekday } from "@utils/date";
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
  { label: "Концентрация", sphereId: "work" },
  { label: "Финансы", sphereId: "finance" },
  { label: "Отдых", sphereId: "rest" },
  { label: "Саморазвитие", sphereId: "growth" },
];

/** Профиль героя: уровень, XP, характеристики, реакция и цитата. */
export class HeroService {
  async me(userId: string, state?: HeroState): Promise<HeroResponse> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!user) throw new NotFoundError("Пользователь не найден");

    const [hero] = await db
      .select()
      .from(heroes)
      .where(eq(heroes.id, user.heroId ?? "NOIR"))
      .limit(1);
    if (!hero) throw new NotFoundError("Герой не найден");

    const entries = await db
      .select()
      .from(ledgerEntries)
      .where(eq(ledgerEntries.userId, userId));

    const date = localDate();
    const week = entries.filter(
      (entry) => entry.date >= startOfWeek(date) && entry.date <= date,
    );
    const sumXp = (source: typeof entries) =>
      source.reduce((total, entry) => total + entry.xp, 0);
    const xp = sumXp(entries);
    const activeDays = new Set(week.map((entry) => entry.date)).size;
    const reaction: HeroState = state ?? "idle";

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
        const value = sumXp(
          entries.filter((entry) => entry.sphereId === sphereId),
        );
        return {
          label,
          value,
          max: Math.max(100, Math.ceil(value / 100) * 100),
        };
      }),
      weekly: {
        completed: week.filter((entry) => entry.source === "task").length,
        regularity: Math.round(
          (activeDays / (((weekday(date) + 6) % 7) + 1)) * 100,
        ),
        xp: sumXp(week),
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
