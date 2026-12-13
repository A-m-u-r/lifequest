import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { timestamps } from "./helpers";

export const userRole = pgEnum("user_role", ["USER_FREE", "USER_PRO"]);
export const heroId = pgEnum("hero_id", ["NOIR", "ZEFIR", "OWL"]);

/** Аккаунты пользователей. */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: userRole("role").notNull().default("USER_FREE"),
  heroId: heroId("hero_id"),
  onboardingCompleted: boolean("onboarding_completed")
    .notNull()
    .default(false),
  consentGivenAt: timestamp("consent_given_at", { withTimezone: true }),
  ...timestamps,
});

/** Коды подтверждения почты и восстановления пароля (одноразовые). */
export const authCodes = pgTable("auth_codes", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  /** "verify" | "reset". */
  kind: text("kind").notNull(),
  codeHash: text("code_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  consumedAt: timestamp("consumed_at", { withTimezone: true }),
  ...timestamps,
});

/** Сессии: cookie-токен и его срок жизни. */
export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ...timestamps,
});

/** Сферы жизни пользователя, выбранные в онбординге. */
export const userSpheres = pgTable("user_spheres", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  sphereId: text("sphere_id").notNull(),
});

/** Дни отпусков и заморозки стрика. */
export const streakStates = pgTable("streak_states", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  /** "frozen" — замороженный день, "vacation" — отпуск. */
  kind: text("kind").notNull(),
  date: text("date"),
  vacationUntil: text("vacation_until"),
  ...timestamps,
});

/** Настройки уведомлений (одна строка на пользователя). */
export const userSettings = pgTable("user_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  morning: boolean("morning").notNull().default(false),
  morningTime: text("morning_time").notNull().default("08:00"),
  evening: boolean("evening").notNull().default(false),
  eveningTime: text("evening_time").notNull().default("21:00"),
  reducedLoad: boolean("reduced_load").notNull().default(false),
  /** Дата последнего признания мягкого возвращения. */
  returnSeenDate: text("return_seen_date"),
  /** Дни, когда день уже отпразднован целиком. */
  celebratedDates: text("celebrated_dates").array().notNull().default([]),
  ...timestamps,
});

export const plans = pgTable("plans", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  price: integer("price").notNull(),
});

/** Опубликованные документы (terms/privacy). */
export const legalDocuments = pgTable("legal_documents", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  paragraphs: text("paragraphs").array().notNull().default(sql_array()),
  ...timestamps,
});

function sql_array(): string[] {
  return [];
}