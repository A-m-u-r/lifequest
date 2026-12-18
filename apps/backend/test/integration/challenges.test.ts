import { expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db, challenges, ledgerEntries } from "@repo/database";
import { partyAction, partyView } from "@modules/party/party.service";
import { calendarZone, shiftDate } from "@utils/date";
import { createUser, testHooks } from "../helpers";
testHooks();
it.each(["coop", "race"] as const)(
  "челлендж %s — участие, одновременные отметки и границы срока",
  async (mode) => {
    const a = await createUser(),
      b = await createUser(),
      c = await createUser();
    await partyAction(a.id, { action: "friend", email: b.email });
    await partyAction(b.id, {
      action: "respond",
      id: (await partyView(b.id)).friends[0]!.id,
      accept: true,
    });
    await calendarZone.run("Asia/Yekaterinburg", () =>
      partyAction(a.id, {
        action: "create",
        mode,
        days: 3,
        target: 4,
        title: "Прогулка",
      }),
    );
    const view = async () => (await partyView(a.id)).challenges[0]!;
    const { id, day, startedOn } = await view();
    expect(startedOn).toBeNull();
    const check = (userId: string, done = true, date = day) =>
      partyAction(userId, { action: "check", done, id, day: date });
    await expect(check(a.id)).rejects.toThrow();
    await partyAction(a.id, { action: "invite", id, friendId: b.id });
    await expect(check(b.id)).rejects.toThrow();
    await partyAction(b.id, { action: "join", id });
    expect(await view()).toMatchObject({
      mode,
      day,
      startedOn: day,
      end: shiftDate(day, 2),
      zone: "Asia/Yekaterinburg",
      target: mode === "coop" ? 4 : 3,
    });
    await expect(check(c.id)).rejects.toThrow();
    await expect(check(b.id, true, shiftDate(day, 1))).rejects.toThrow();
    await Promise.all([check(a.id), check(a.id), check(b.id)]);
    expect(await view()).toMatchObject({ done: true, total: 2 });
    expect((await view()).members.map((m) => m.score)).toEqual([1, 1]);
    const entries = () =>
      db.select().from(ledgerEntries).where(eq(ledgerEntries.userId, a.id));
    expect(await entries()).toMatchObject([
      { xp: 20, coins: 10, challengeId: id },
    ]);
    await Promise.all([check(a.id, false), check(a.id, false)]);
    expect(await entries()).toHaveLength(0);
    expect(await view()).toMatchObject({ done: false, total: 1 });
    await db
      .update(challenges)
      .set({ startedOn: shiftDate(day, -3) })
      .where(eq(challenges.id, id));
    expect((await view()).finished).toBe(true);
    await expect(check(a.id)).rejects.toThrow();
    await expect(check(b.id, false)).rejects.toThrow();
    await partyAction(b.id, { action: "leave", id });
    expect((await partyView(b.id)).challenges).toHaveLength(0);
    expect((await view()).members.map((m) => m.score).sort()).toEqual([0, 1]);
    await partyAction(a.id, { action: "leave", id });
    expect((await partyView(a.id)).challenges).toHaveLength(0);
    expect(
      await db
        .select()
        .from(ledgerEntries)
        .where(eq(ledgerEntries.userId, b.id)),
    ).toHaveLength(1);
  },
);

it.each([true, false])(
  "удаление друга сохраняет историю и награды, удаляет только совместное участие (организатор %s)",
  async (owner) => {
    const a = await createUser(),
      b = await createUser(),
      c = await createUser();
    for (const friend of [b, c]) {
      await partyAction(a.id, { action: "friend", email: friend.email });
      await partyAction(friend.id, {
        action: "respond",
        id: (await partyView(friend.id)).friends[0]!.id,
        accept: true,
      });
    }
    const create = async (title: string, players: string[]) => {
      await partyAction(a.id, {
        action: "create",
        title,
        mode: title === "активный" ? "race" : "coop",
      });
      const group = (await partyView(a.id)).challenges.find(
        (g) => g.title === title,
      )!;
      for (const friendId of players) {
        await partyAction(a.id, { action: "invite", id: group.id, friendId });
        await partyAction(friendId, { action: "join", id: group.id });
      }
      return group;
    };
    const current = await create("активный", [b.id]);
    const old = await create("завершённый", [b.id]);
    const team = await create("команда", [b.id, c.id]);
    const independent = await create("другие", [c.id]);
    const pending = await create("ждём", []);
    await partyAction(a.id, {
      action: "invite",
      id: pending.id,
      friendId: b.id,
    });
    for (const group of [old, current]) {
      await partyAction(b.id, {
        action: "check",
        id: group.id,
        day: group.day,
        done: true,
      });
    }
    await db
      .update(challenges)
      .set({ startedOn: shiftDate(old.day, -8) })
      .where(eq(challenges.id, old.id));
    const before = (await partyView(b.id)).challenges.find(
      (g) => g.id === old.id,
    );
    const rewards = () =>
      db
        .select()
        .from(ledgerEntries)
        .where(eq(ledgerEntries.userId, b.id))
        .orderBy(ledgerEntries.id);
    const earned = await rewards();
    const cmd = {
      action: "unfriend" as const,
      id: (await partyView(b.id)).friends[0]!.id,
    };
    await expect(partyAction(c.id, cmd)).rejects.toThrow();
    await partyAction(owner ? a.id : b.id, cmd);
    const av = await partyView(a.id),
      bv = await partyView(b.id);
    expect(av.friends.map((f) => f.friendId)).toEqual([c.id]);
    expect(bv.friends).toHaveLength(0);
    expect(bv.challenges).toEqual([before]);
    expect(av.challenges.map((g) => g.id).sort()).toEqual(
      [team.id, old.id, independent.id, pending.id].sort(),
    );
    expect(
      av.challenges
        .find((g) => g.id === team.id)
        ?.members.map((m) => m.id)
        .sort(),
    ).toEqual([a.id, c.id].sort());
    expect(await rewards()).toEqual(earned);
    await expect(
      partyAction(b.id, { action: "join", id: pending.id }),
    ).rejects.toThrow();
    await expect(
      partyAction(a.id, {
        action: "check",
        id: current.id,
        day: current.day,
        done: true,
      }),
    ).rejects.toThrow();
  },
);
