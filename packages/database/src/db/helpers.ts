import { pgTable, timestamp } from "drizzle-orm/pg-core";

/** Общие колонки времени для всех таблиц. */
export const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
};