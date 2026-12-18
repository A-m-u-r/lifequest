import {
  pgTable,
  uuid,
  text,
  boolean,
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
});
export const members = pgTable(
  "challenge_members",
  {
    challengeId: uuid("challenge_id")
      .notNull()
      .references(() => challenges.id, { onDelete: "cascade" }),
    userId: user("user_id"),
    accepted: boolean("accepted").notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.challengeId, t.userId] }),
    index("members_user").on(t.userId),
  ],
);
