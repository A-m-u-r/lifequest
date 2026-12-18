import { and, eq, or, inArray } from "drizzle-orm";
import { db, users, friendships, challenges, members } from "@repo/database";
import { BadRequestError, ConflictError, NotFoundError } from "@error";
import { z } from "zod";

const id = z.string().uuid();
export const partyCommand = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("friend"),
    email: z.string().trim().email().toLowerCase(),
  }),
  z.object({ action: z.literal("respond"), id, accept: z.boolean() }),
  z.object({
    action: z.literal("create"),
    title: z.string().trim().min(1).max(120),
  }),
  z.object({ action: z.literal("invite"), id, friendId: id }),
  z.object({ action: z.literal("join"), id }),
  z.object({ action: z.literal("leave"), id }),
]);
const pair = (a: string, b: string) => [a, b].sort().join(":");
const missing = () => new NotFoundError("Приглашение или челлендж недоступны");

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
      accepted: members.accepted,
    })
    .from(members)
    .innerJoin(challenges, eq(members.challengeId, challenges.id))
    .where(eq(members.userId, userId));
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
    challenges: mine.map((c) => ({
      id: c.id,
      title: c.title,
      organizer: c.owner === userId,
      accepted: c.accepted,
      members: seats
        .filter(
          (s) => s.challengeId === c.id && (s.accepted || c.owner === userId),
        )
        .map((s) => ({
          id: s.userId,
          name: names.get(s.userId),
          accepted: s.accepted,
        })),
    })),
  };
}

export async function partyAction(
  userId: string,
  command: z.infer<typeof partyCommand>,
) {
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
        const [created] = await tx
          .insert(challenges)
          .values({ title: command.title, owner: userId })
          .returning();
        if (!created) throw new ConflictError("Не удалось создать челлендж");
        await tx
          .insert(members)
          .values({ challengeId: created.id, userId, accepted: true });
        return;
      }
      default: {
        const [challenge] = await tx
          .select()
          .from(challenges)
          .where(eq(challenges.id, command.id))
          .for("update");
        if (!challenge) throw missing();
        if (command.action === "invite") {
          if (challenge.owner !== userId) throw missing();
          const [friend] = await tx
            .select()
            .from(friendships)
            .where(
              and(
                eq(friendships.pair, pair(userId, command.friendId)),
                eq(friendships.accepted, true),
              ),
            );
          if (!friend) throw missing();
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
        } else if (challenge.owner === userId)
          await tx.delete(challenges).where(eq(challenges.id, command.id));
        else await tx.delete(members).where(where);
      }
    }
  });
}
