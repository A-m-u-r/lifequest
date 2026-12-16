import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { timestamps } from "./helpers";
import { users } from "./core";

export const difficulty = pgEnum("difficulty", ["easy", "medium", "hard"]);
export const taskKind = pgEnum("task_kind", ["quest", "habit"]);

/** Дела и привычки пользователя. */
export const tasks = pgTable("tasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  kind: taskKind("kind").notNull(),
  difficulty: difficulty("difficulty").notNull(),
  xpReward: integer("xp_reward"),
  sphereId: text("sphere_id"),
  goalId: uuid("goal_id").references(() => goals.id, { onDelete: "set null" }),
  templateId: text("template_id"),
  /** Целевая дата для разовых дел (YYYY-MM-DD). */
  date: text("date"),
  /** Дни недели привычки (0=вс … 6=сб). */
  weekdays: integer("weekdays").array(),
  ...timestamps,
});

/** Журнал выполнений — источник XP, монет и стрика. */
export const ledgerEntries = pgTable("ledger_entries", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  /** Ключ операции: task:<id>[:date], step:<id>, goal:<id>. */
  entryKey: text("entry_key").notNull(),
  source: text("source").notNull(),
  xp: integer("xp").notNull(),
  coins: integer("coins").notNull(),
  sphereId: text("sphere_id"),
  date: text("date").notNull(),
  ...timestamps,
});

/** Долгосрочные цели с подзадачами. */
export const goals = pgTable("goals", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  deadline: text("deadline"),
  sphereId: text("sphere_id").notNull(),
  grandReward: text("grand_reward"),
  ...timestamps,
});

/** Подзадачи цели. */
export const goalSteps = pgTable("goal_steps", {
  id: uuid("id").primaryKey().defaultRandom(),
  goalId: uuid("goal_id")
    .notNull()
    .references(() => goals.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  xpReward: integer("xp_reward").notNull(),
  done: boolean("done").notNull().default(false),
  ...timestamps,
});

/** Личные награды-цели пользователя. */
export const rewards = pgTable("rewards", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  icon: text("icon").notNull(),
  cost: integer("cost").notNull(),
  pinned: boolean("pinned").notNull().default(false),
  description: text("description"),
  ...timestamps,
});

/** Обмены монет на награды (купон с идемпотентным exchangeId). */
export const rewardExchanges = pgTable("reward_exchanges", {
  id: text("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  rewardId: uuid("reward_id")
    .notNull()
    .references(() => rewards.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  cost: integer("cost").notNull(),
  date: text("date").notNull(),
  ...timestamps,
});

/** Справочник героев (статичные данные, доступны публично). */
export const heroes = pgTable("heroes", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  icon: text("icon").notNull(),
  description: text("description").notNull(),
});

/** Справочник сфер жизни. */
export const spheres = pgTable("spheres", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  icon: text("icon").notNull(),
});

/** Шаблоны первых дел для онбординга. */
export const templates = pgTable("templates", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  sphereId: text("sphere_id").notNull(),
  difficulty: difficulty("difficulty").notNull(),
});
