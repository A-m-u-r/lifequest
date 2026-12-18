import type {
  Hero,
  HeroState,
  Reward,
  Streak,
  Task,
  Wallet,
} from "../contracts";
import { localDate, shiftDate, weekday } from "@/shared/lib/calendar";
import { heroes, levelSize, taskXp } from "./fixtures";
import type { Account, StoredTask } from "./store";

export const taskKey = (task: StoredTask, date: string) =>
  `task:${task.id}${task.kind === "habit" ? `:${date}` : ""}`;

export function presentTask(
  account: Account,
  task: StoredTask,
  date: string,
): Task {
  return {
    ...task,
    xpReward: task.xpReward ?? taskXp[task.difficulty],
    done: Boolean(account.ledger[taskKey(task, date)]),
  };
}

export function todayTasks(account: Account, date: string) {
  return account.tasks
    .filter((task) =>
      task.kind === "habit"
        ? task.weekdays?.includes(weekday(date))
        : task.date === date,
    )
    .map((task) => presentTask(account, task, date));
}

export function wallet(account: Account): Wallet {
  const earnings = Object.values(account.ledger).reduce(
    (total, entry) => total + entry.coins,
    0,
  );
  return {
    coins:
      earnings -
      account.exchanges.reduce((total, exchange) => total + exchange.cost, 0),
  };
}

export function rewards(account: Account): Reward[] {
  const { coins } = wallet(account);
  return account.rewards.map((reward) => ({
    ...reward,
    affordable: coins >= reward.cost,
  }));
}

export function startOfWeek(date: string) {
  return shiftDate(date, -((weekday(date) + 6) % 7));
}

export function streak(account: Account, date = localDate()): Streak {
  const entries = Object.values(account.ledger);
  const completedDates = new Set(entries.map((entry) => entry.date));
  const dayState = (day: string) => {
    if (completedDates.has(day)) return "done";
    if (account.frozen.includes(day)) return "freeze";
    if (
      (account.vacationFrom &&
        account.vacationUntil &&
        day >= account.vacationFrom &&
        day <= account.vacationUntil) ||
      account.vacations?.some(
        (vacation) => day >= vacation.from && day <= vacation.until,
      )
    )
      return "rest";
    return "empty";
  };
  let length = 0;
  let cursor = dayState(date) === "empty" ? shiftDate(date, -1) : date;
  while (dayState(cursor) !== "empty") {
    if (dayState(cursor) === "done") length++;
    cursor = shiftDate(cursor, -1);
  }
  const yesterday = shiftDate(date, -1);
  // Пропуск можно защитить, если до него была серия, включая дни отдыха.
  let previous = shiftDate(yesterday, -1);
  while (dayState(previous) === "rest" || dayState(previous) === "freeze") {
    previous = shiftDate(previous, -1);
  }

  const remaining = (on: string) => {
    const start = startOfWeek(on);
    const end = shiftDate(start, 7);
    return Math.max(
      0,
      2 -
        account.frozen.filter(
          (day) => day !== null && day >= start && day < end,
        ).length,
    );
  };
  return {
    days: Array.from({ length: 7 }, (_, offset) => {
      const day = shiftDate(startOfWeek(date), offset);
      return { date: day, state: dayState(day) };
    }),
    length,
    freezesLeft: remaining(date),
    canFreeze:
      dayState(yesterday) === "empty" &&
      remaining(yesterday) > 0 &&
      dayState(previous) === "done",
    yesterday: {
      date: yesterday,
      state: dayState(yesterday),
      freezesLeft: remaining(yesterday),
    },
    vacationUntil:
      account.vacationFrom &&
      account.vacationFrom <= date &&
      account.vacationUntil &&
      account.vacationUntil >= date
        ? account.vacationUntil
        : undefined,
    softReturn:
      dayState(yesterday) === "empty" &&
      entries.some((entry) => entry.date < yesterday) &&
      account.returnSeen !== date,
    reducedLoad: account.reducedLoad,
  };
}

const quotes: Record<Hero["id"], Record<HeroState, string>> = {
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

export function hero(account: Account, state?: HeroState): Hero {
  const current =
    heroes.find(({ id }) => id === account.user.heroId) ?? heroes[0];
  const date = localDate();
  const entries = Object.values(account.ledger);
  const week = entries.filter(
    (entry) => entry.date >= startOfWeek(date) && entry.date <= date,
  );
  const sumXp = (source: typeof entries) =>
    source.reduce((total, entry) => total + entry.xp, 0);
  const xp = sumXp(entries);
  const last = entries
    .map((e) => e.date)
    .sort()
    .at(-1);
  const reaction =
    state ??
    (last && last <= shiftDate(date, -7)
      ? "sleep"
      : last && last < shiftDate(date, -1)
        ? "support"
        : "idle");
  return {
    ...current,
    level: Math.floor(xp / levelSize) + 1,
    xp: xp % levelSize,
    xpToNext: levelSize,
    state: reaction,
    quote: quotes[current.id][reaction],
    stats: [
      { label: "Здоровье", id: "health" },
      { label: "Интеллект", id: "study" },
      { label: "Дисциплина", id: "work" },
      { label: "Финансы", id: "finance" },
      { label: "Отдых", id: "rest" },
      { label: "Саморазвитие", id: "growth" },
    ].map(({ label, id }) => {
      const value = sumXp(entries.filter((entry) => entry.sphereId === id));
      return { label, value, max: Math.max(100, Math.ceil(value / 100) * 100) };
    }),
    weekly: {
      completed: Object.entries(account.ledger).filter(
        ([key, entry]) =>
          key.startsWith("task:") &&
          entry.date >= startOfWeek(date) &&
          entry.date <= date,
      ).length,
      regularity: Math.round(
        (new Set(week.map((entry) => entry.date)).size /
          (((weekday(date) + 6) % 7) + 1)) *
          100,
      ),
      xp: sumXp(week),
    },
  };
}
