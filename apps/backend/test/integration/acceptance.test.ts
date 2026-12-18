import { it, expect } from "vitest";
import {
  db,
  ledgerEntries,
  goalSteps,
  templates,
  tasks,
  users,
} from "@repo/database";
import { eq } from "drizzle-orm";
import { TaskService } from "@modules/task/task.service";
import { HeroService } from "@modules/hero/hero.service";
import { GoalService } from "@modules/goal/goal.service";
import { AuthService } from "@modules/auth/auth.service";
import { OnboardingService } from "@modules/hero/onboarding.service";
import { RewardService } from "@modules/reward/reward.service";
import { partyAction, partyView } from "@modules/party/party.service";
import { taskInputSchema, todayQuerySchema } from "@repo/schemas";
import { calendarZone, localDate, shiftDate } from "@utils/date";
import { createUser, testHooks } from "../helpers";

testHooks();
const hero = new HeroService();
const task = new TaskService(hero);
const shop = new RewardService(task);
const goal = new GoalService();
const quest = {
  title: "Квест",
  kind: "quest",
  difficulty: "easy",
  date: localDate(),
} as const;
const reward = { title: "Купон", icon: "star", cost: 10, pinned: false };

it("сериализует отметки, повторную покупку и отмену после траты", async () => {
  const { id } = await createUser();
  const t = await task.create(id, quest);
  const mark = (done: boolean) => task.toggleDone(id, t.id, done);
  const results = await Promise.all([mark(true), mark(true)]);
  expect(results.filter((r) => r.earned)).toHaveLength(1);
  expect((await hero.me(id)).xp).toBe(20);
  await Promise.all([mark(false), mark(false)]);
  expect((await task.wallet(id)).coins).toBe(0);
  await mark(true);
  await shop.create(id, reward);
  const r = (await shop.list(id))[0]!;
  const buy = (key: string) => shop.claim(id, r.id, key);
  const both = await Promise.allSettled([buy("one"), buy("two")]);
  expect(both.filter((result) => result.status === "fulfilled")).toHaveLength(
    1,
  );
  const coupon = (await shop.history(id))[0]!;
  expect((await buy(coupon.id)).coupon.id).toBe(coupon.id);
  await expect(
    shop.claim((await createUser()).id, r.id, coupon.id),
  ).rejects.toThrow("Ключ");
  await expect(shop.claim(id, t.id, coupon.id)).rejects.toThrow("Ключ");
  await expect(mark(false)).rejects.toThrow("потрачены");
  expect((await task.get(id, t.id)).done).toBe(true);
  await task.remove(id, t.id);
  expect(await task.wallet(id)).toEqual({ coins: 0 });
  expect((await hero.me(id)).xp).toBe(20);
});
it("повтор одного ключа, две обеспеченные покупки и гонка отмены", async () => {
  const { id } = await createUser();
  const t = await task.create(id, { ...quest, difficulty: "medium" });
  await task.toggleDone(id, t.id, true);
  await shop.create(id, reward);
  const r = (await shop.list(id))[0]!;
  const buy = (key: string) => shop.claim(id, r.id, key);
  const [a, b] = await Promise.all([buy("a"), buy("a")]);
  expect(a.coupon).toEqual(b.coupon);
  await expect(task.toggleDone(id, t.id, false)).rejects.toThrow("потрачены");
  await buy("b");
  const other = await task.create(id, quest);
  await task.toggleDone(id, other.id, true);
  const race = await Promise.allSettled([
    task.toggleDone(id, other.id, false),
    buy("c"),
  ]);
  expect(race.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect((await task.wallet(id)).coins).toBe(0);
});
it("даты, часовые пояса и разные дни привычки", async () => {
  expect(todayQuerySchema.safeParse({ date: "2026-02-31" }).success).toBe(
    false,
  );
  expect(todayQuerySchema.safeParse({ date: "2024-02-29" }).success).toBe(true);
  expect(
    calendarZone.run("Asia/Yekaterinburg", () =>
      localDate(new Date("2026-12-20T19:15:00Z")),
    ),
  ).toBe("2026-12-21");
  const { id } = await createUser();
  const habit = {
    ...quest,
    kind: "habit" as const,
    weekdays: [0, 1, 2, 3, 4, 5, 6],
  };
  for (const weekdays of [[], [1, 1], undefined])
    expect(taskInputSchema.safeParse({ ...habit, weekdays }).success).toBe(
      false,
    );
  const t = await task.create(id, habit);
  const mark = (n: number) =>
    task.toggleDone(id, t.id, true, shiftDate(localDate(), n));
  await Promise.all([mark(-1), mark(-1), mark(0)]);
  expect((await task.wallet(id)).coins).toBe(20);
  expect((await task.get(id, t.id)).done).toBe(true);
  await expect(mark(1)).rejects.toThrow();
  await expect(task.edit(id, t.id, quest)).rejects.toThrow();
  await task.remove(id, t.id);
  expect((await task.wallet(id)).coins).toBe(20);
});
it("199 из 200, два последних шага и откат при недоступном бонусе", async () => {
  const { id } = await createUser();
  const g = await goal.create(id, { title: "Цель", sphereId: "health" });
  const steps = await db
    .insert(goalSteps)
    .values(
      Array.from({ length: 200 }, (_, i) => ({
        userId: id,
        goalId: g.id,
        title: String(i),
        xpReward: 2,
        done: i < 198,
      })),
    )
    .returning();
  const set = (n: number, done = true) =>
    goal.setStepDone(id, steps[n]!.id, done);
  await set(198);
  expect((await goal.get(id, g.id)).progress).toBe(99);
  expect((await task.wallet(id)).coins).toBe(1);
  await set(198, false);
  await Promise.all([set(198), set(199), set(199)]);
  expect((await task.wallet(id)).coins).toBe(27);
  await shop.create(id, reward);
  await shop.claim(id, (await shop.list(id))[0]!.id, "goal");
  await expect(set(199, false)).rejects.toThrow("потрачены");
  await expect(
    goal.addStep(id, g.id, { title: "Ещё", xpReward: 2 }),
  ).rejects.toThrow("потрачены");
  expect((await goal.get(id, g.id)).progress).toBe(100);
  expect(
    await db.select().from(ledgerEntries).where(eq(ledgerEntries.userId, id)),
  ).toHaveLength(3);
});
it("онбординг можно повторить после ошибки, два запроса создают один набор", async () => {
  const { id } = await createUser();
  const service = new OnboardingService(new AuthService(db));
  const t = (await db.select().from(templates))[0]!;
  const input = {
    heroId: "OWL" as const,
    spheres: [t.sphereId],
    templateIds: [t.id],
  };
  await expect(
    service.complete(id, { ...input, templateIds: ["missing"] }),
  ).rejects.toThrow();
  expect(
    (await db.select().from(users).where(eq(users.id, id)))[0]
      ?.onboardingCompleted,
  ).toBe(false);
  await Promise.all([service.complete(id, input), service.complete(id, input)]);
  expect(
    await db.select().from(tasks).where(eq(tasks.userId, id)),
  ).toHaveLength(1);
});
it("только приглашённый друг решает вступить, отказаться или выйти", async () => {
  const a = await createUser(),
    b = await createUser(),
    c = await createUser();
  await partyAction(a.id, { action: "friend", email: b.email });
  const link = (await partyView(b.id)).friends[0]!;
  await partyAction(b.id, { action: "respond", id: link.id, accept: true });
  await partyAction(a.id, { action: "create", title: "Читать" });
  const { id } = (await partyView(a.id)).challenges[0]!;
  const invite = () =>
    partyAction(a.id, { action: "invite", id, friendId: b.id });
  await invite();
  expect((await partyView(b.id)).challenges[0]?.accepted).toBe(false);
  await partyAction(b.id, { action: "leave", id });
  await invite();
  expect((await partyView(c.id)).challenges).toEqual([]);
  await expect(partyAction(c.id, { action: "join", id })).rejects.toThrow();
  for (let i = 0; i < 2; i++) await partyAction(b.id, { action: "join", id });
  expect((await partyView(b.id)).challenges[0]?.members).toHaveLength(2);
  await partyAction(b.id, { action: "leave", id });
  expect((await partyView(b.id)).challenges).toEqual([]);
});

it("повтор создания после обрыва, подмена данных и независимые аккаунты", async () => {
  const { id } = await createUser();
  const key = crypto.randomUUID();
  const [a, b] = await Promise.all([
    task.create(id, quest, key),
    task.create(id, quest, key),
  ]);
  expect(a.id).toBe(b.id);
  expect(await task.list(id)).toHaveLength(1);
  await expect(
    task.create(id, { ...quest, title: "Другое" }, key),
  ).rejects.toThrow("Ключ");
  expect((await task.create((await createUser()).id, quest, key)).id).not.toBe(
    a.id,
  );
  const g = { title: "Книга", sphereId: "study" };
  const gid = crypto.randomUUID(),
    sid = crypto.randomUUID();
  for (let i = 0; i < 2; i++) {
    const created = await goal.create(id, g, gid);
    await goal.addStep(
      id,
      created.id,
      { title: "Оглавление", xpReward: 30 },
      sid,
    );
  }
  expect((await goal.list(id))[0]?.steps).toHaveLength(1);
});

it("смена спутника и пропуск недели сохраняют уровни и монеты", async () => {
  const { id } = await createUser();
  const date = shiftDate(localDate(), -8);
  const t = await task.create(id, { ...quest, date, sphereId: "health" });
  await task.toggleDone(id, t.id, true, date);
  const original = await hero.me(id);
  expect(original.state).toBe("sleep");
  for (const name of ["OWL", "ZEFIR", "NOIR"] as const) {
    await hero.select(id, name);
    expect(await hero.me(id)).toMatchObject({
      id: name,
      level: original.level,
      xp: 20,
      stats: original.stats,
    });
    expect(await task.wallet(id)).toEqual({ coins: 10 });
  }
  const next = await task.create(id, quest);
  await task.toggleDone(id, next.id, true);
  expect(await hero.me(id)).toMatchObject({ xp: 40, state: "idle" });
});
