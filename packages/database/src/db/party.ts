import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";
import { users } from "./core";

const user = (name: string) =>
  uuid(name)
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });
export const friendships = pgTable("friendships", {
  id: uuid("id").primaryKey().defaultRandom(),
  sender: user("sender"),
  recipient: user("recipient"),
  pair: text("pair").notNull().unique(),
  accepted: boolean("accepted").notNull().default(false),
});
export const challenges = pgTable("challenges", {
  id: uuid("id").primaryKey().defaultRandom(),
  owner: user("owner"),
  title: text("title").notNull(),
  mode: text("mode", { enum: ["coop", "race"] })
    .notNull()
    .default("coop"),
  days: integer("days").notNull().default(7),
  target: integer("target").notNull().default(7),
  zone: text("zone").notNull().default("Europe/Moscow"),
  startedOn: text("started_on"),
});
export const members = pgTable(
  "challenge_members",
  {
    challengeId: uuid("challenge_id")
      .notNull()
      .references(() => challenges.id, { onDelete: "cascade" }),
    userId: user("user_id"),
    hidden: boolean("hidden").notNull().default(false),
    accepted: boolean("accepted").notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.challengeId, t.userId] }),
    index("members_user").on(t.userId),
  ],
);
