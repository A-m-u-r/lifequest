import { calendarZone, localDate, shiftDate } from "@utils/date";
import { withAccount, checkBalance } from "../account-transaction";
import { TASK_XP } from "../hero/hero.service";
import { and, eq, or, inArray, sql } from "drizzle-orm";
import {
  db,
  users,
  friendships,
  challenges,
  members,
  ledgerEntries,
} from "@repo/database";
import { BadRequestError, ConflictError, NotFoundError } from "@error";
import { z } from "zod";

const id = z.string().uuid();
export const partyCommand = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("friend"),
    email: z.string().trim().email().toLowerCase(),
  }),
  z.object({ action: z.literal("unfriend"), id }),
  z.object({ action: z.literal("respond"), id, accept: z.boolean() }),
  z.object({
    action: z.literal("create"),
    title: z.string().trim().min(1).max(120),
    mode: z.enum(["coop", "race"]).optional(),
    days: z.number().int().min(1).max(30).optional(),
    target: z.number().int().positive().max(60).optional(),
  }),
  z.object({ action: z.literal("invite"), id, friendId: id }),
  z.object({ action: z.literal("join"), id }),
  z.object({
    action: z.literal("check"),
    id,
    done: z.boolean(),
    day: z.string().date(),
  }),
  z.object({ action: z.literal("leave"), id }),
]);
const pair = (a: string, b: string) => [a, b].sort().join(":");
const missing = () => new NotFoundError("Приглашение или челлендж недоступны");

type Challenge = typeof challenges.$inferSelect;

// Дата одна для всей команды, даже если игроки находятся в разных часовых поясах.
function period(c: Pick<Challenge, "startedOn" | "days" | "zone">) {
  const day = calendarZone.run(c.zone, () => localDate());
  const end = c.startedOn ? shiftDate(c.startedOn, c.days - 1) : null;
  return { day, end, finished: !!end && day > end };
}

export async function partyView(userId: string) {
  const links = await db
    .select()
    .from(friendships)
    .where(
      or(eq(friendships.sender, userId), eq(friendships.recipient, userId)),
    );
  const mine = await db
    .select({
      id: challenges.id,
      title: challenges.title,
      owner: challenges.owner,
      startedOn: challenges.startedOn,
      zone: challenges.zone,
      mode: challenges.mode,
      days: challenges.days,
      target: challenges.target,
      accepted: members.accepted,
    })
    .from(members)
    .innerJoin(challenges, eq(members.challengeId, challenges.id))
    .where(and(eq(members.userId, userId), eq(members.hidden, false)));
  const seats = await db
    .select()
    .from(members)
    .where(
      inArray(
        members.challengeId,
        mine.map((c) => c.id),
      ),
    );
  const ids = new Set([
    ...links.flatMap((f) => [f.sender, f.recipient]),
    ...seats.map((s) => s.userId),
  ]);
  const people = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(inArray(users.id, [...ids]));
  const scores = await db
    .select({
      challengeId: ledgerEntries.challengeId,
      userId: ledgerEntries.userId,
      count: sql<number>`count(*)`.mapWith(Number),
      last: sql<string>`max(${ledgerEntries.date})`,
    })
    .from(ledgerEntries)
    .where(
      inArray(
        ledgerEntries.challengeId,
        mine.filter((c) => c.accepted).map((c) => c.id),
      ),
    )
    .groupBy(ledgerEntries.challengeId, ledgerEntries.userId);
  const byMember = new Map(
    scores.map((s) => [pair(s.challengeId!, s.userId), s]),
  );
  const names = new Map(people.map((p) => [p.id, p.name]));
  return {
    friends: links.map((f) => {
      const outgoing = f.sender === userId;
      const friendId = outgoing ? f.recipient : f.sender;
      return {
        id: f.id,
        friendId,
        name: names.get(friendId),
        status: f.accepted ? "accepted" : outgoing ? "outgoing" : "incoming",
      };
    }),
    challenges: mine.flatMap((c) => {
      const { day, end, finished } = period(c);
      if (finished && !c.accepted) return [];
      const group = seats.filter(
        (s) =>
          s.challengeId === c.id &&
          (s.accepted || (!finished && c.owner === userId)),
      );
      return [
        {
          id: c.id,
          title: c.title,
          organizer: c.owner === userId,
          accepted: c.accepted,
          mode: c.mode,
          days: c.days,
          target: c.target,
          zone: c.zone,
          startedOn: c.startedOn,
          day,
          end,
          finished,
          done: byMember.get(pair(c.id, userId))?.last === day,
          total: scores
            .filter((s) => s.challengeId === c.id)
            .reduce((sum, s) => sum + s.count, 0),
          members: group.map((s) => ({
            id: s.userId,
            name: names.get(s.userId),
            accepted: s.accepted,
            score: s.accepted
              ? (byMember.get(pair(c.id, s.userId))?.count ?? 0)
              : 0,
          })),
        },
      ];
    }),
  };
}

export async function partyAction(
  userId: string,
  command: z.infer<typeof partyCommand>,
) {
  if (command.action === "check") {
    return withAccount(userId, async (tx) => {
      const [challenge] = await tx
        .select()
        .from(challenges)
        .where(eq(challenges.id, command.id))
        .for("update");
      if (!challenge) throw missing();
      const [seat] = await tx
        .select()
        .from(members)
        .where(
          and(
            eq(members.challengeId, command.id),
            eq(members.userId, userId),
            eq(members.accepted, true),
          ),
        );
      if (!seat) throw missing();
      const { day, finished } = period(challenge);
      if (
        !challenge.startedOn ||
        day < challenge.startedOn ||
        finished ||
        command.day !== day
      )
        throw new ConflictError(
          "Сегодняшняя отметка недоступна. Обнови челлендж.",
        );
      const key = "challenge:" + challenge.id + ":" + day;
      const xp = TASK_XP.easy!;
      const coins = Math.floor(xp / 2);
      if (command.done) {
        const [entry] = await tx
          .insert(ledgerEntries)
          .values({
            userId,
            entryKey: key,
            source: "challenge",
            challengeId: challenge.id,
            date: day,
            xp,
            coins,
          })
          .onConflictDoNothing()
          .returning({ id: ledgerEntries.id });
        return { changed: !!entry };
      }
      const [removed] = await tx
        .delete(ledgerEntries)
        .where(
          and(
            eq(ledgerEntries.userId, userId),
            eq(ledgerEntries.entryKey, key),
          ),
        )
        .returning({ id: ledgerEntries.id });
      if (removed) await checkBalance(userId, tx);
      return { changed: !!removed };
    });
  }
  await db.transaction(async (tx) => {
    switch (command.action) {
      case "friend": {
        const [other] = await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, command.email));
        if (!other)
          throw new NotFoundError(
            "В LifeQuest нет аккаунта с такой почтой. Проверь адрес друга.",
          );
        if (other.id === userId)
          throw new BadRequestError(
            "Это почта твоего аккаунта. Введи адрес друга.",
          );
        await tx
          .insert(friendships)
          .values({
            sender: userId,
            recipient: other.id,
            pair: pair(userId, other.id),
          })
          .onConflictDoNothing();
        return;
      }
      case "unfriend": {
        const [link] = await tx
          .delete(friendships)
          .where(
            and(
              eq(friendships.id, command.id),
              eq(friendships.accepted, true),
              or(
                eq(friendships.sender, userId),
                eq(friendships.recipient, userId),
              ),
            ),
          )
          .returning();
        if (!link)
          throw new NotFoundError("Этого пользователя уже нет в друзьях.");
        const friendId = link.sender === userId ? link.recipient : link.sender;
        const seatsOf = (id: string) =>
          tx
            .select({ id: members.challengeId })
            .from(members)
            .where(eq(members.userId, id));
        const shared = await tx
          .select()
          .from(challenges)
          .where(
            and(
              inArray(challenges.id, seatsOf(userId)),
              inArray(challenges.id, seatsOf(friendId)),
            ),
          )
          .orderBy(challenges.id)
          .for("update");
        for (const group of shared) {
          if (period(group).finished) continue;
          const seats = await tx
            .select()
            .from(members)
            .where(eq(members.challengeId, group.id));
          const mine = seats.find((s) => s.userId === userId);
          const theirs = seats.find((s) => s.userId === friendId);
          if (!mine || !theirs) continue;
          const together = mine.accepted && theirs.accepted;
          // Only revoke invitations sent directly between these two users.
          if (!together && group.owner !== userId && group.owner !== friendId)
            continue;
          if (
            together &&
            group.startedOn &&
            seats.filter((s) => s.accepted).length === 2
          ) {
            await tx.delete(challenges).where(eq(challenges.id, group.id));
          } else {
            const departing = group.owner === userId ? friendId : userId;
            await tx
              .delete(members)
              .where(
                and(
                  eq(members.challengeId, group.id),
                  eq(members.userId, departing),
                ),
              );
          }
        }
        return;
      }
      case "respond": {
        const where = and(
          eq(friendships.id, command.id),
          eq(friendships.recipient, userId),
          eq(friendships.accepted, false),
        );
        if (command.accept)
          await tx.update(friendships).set({ accepted: true }).where(where);
        else await tx.delete(friendships).where(where);
        return;
      }
      case "create": {
        const days = command.days ?? 7;
        const mode = command.mode ?? "coop";
        const target = mode === "coop" ? (command.target ?? days) : days;
        if (target > days * 2)
          throw new BadRequestError(
            "Для двоих цель не должна превышать две отметки в день.",
          );
        const [created] = await tx
          .insert(challenges)
          .values({
            title: command.title,
            owner: userId,
            mode,
            days,
            target,
            zone: calendarZone.getStore() ?? "Europe/Moscow",
          })
          .returning();
        if (!created) throw new ConflictError("Не удалось создать челлендж");
        await tx
          .insert(members)
          .values({ challengeId: created.id, userId, accepted: true });
        return;
      }
      default: {
        // Both operations lock the friendship before locking any challenge.
        if (command.action === "invite") {
          const [friend] = await tx
            .select()
            .from(friendships)
            .where(
              and(
                eq(friendships.pair, pair(userId, command.friendId)),
                eq(friendships.accepted, true),
              ),
            )
            .for("update");
          if (!friend) throw missing();
        }
        const [challenge] = await tx
          .select()
          .from(challenges)
          .where(eq(challenges.id, command.id))
          .for("update");
        if (!challenge) throw missing();
        const { day, finished } = period(challenge);
        if (finished && command.action !== "leave")
          throw new ConflictError("Челлендж завершён.");
        if (command.action === "invite") {
          if (challenge.owner !== userId) throw missing();
          await tx
            .insert(members)
            .values({ challengeId: command.id, userId: command.friendId })
            .onConflictDoNothing();
          return;
        }
        const where = and(
          eq(members.challengeId, command.id),
          eq(members.userId, userId),
        );
        if (command.action === "join") {
          const [seat] = await tx
            .update(members)
            .set({ accepted: true })
            .where(where)
            .returning();
          if (!seat) throw missing();
          if (!challenge.startedOn && userId !== challenge.owner)
            await tx
              .update(challenges)
              .set({ startedOn: day })
              .where(eq(challenges.id, command.id));
        } else if (finished) {
          await tx.update(members).set({ hidden: true }).where(where);
        } else if (challenge.owner === userId)
          await tx.delete(challenges).where(eq(challenges.id, command.id));
        else await tx.delete(members).where(where);
      }
    }
  });
}
