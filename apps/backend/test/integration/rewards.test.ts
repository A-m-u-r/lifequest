import { beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { db, ledgerEntries, rewards } from "@repo/database";
import { eq } from "drizzle-orm";
import { RewardService } from "@modules/reward/reward.service";
import { TaskService } from "@modules/task/task.service";
import { HeroService } from "@modules/hero/hero.service";
import { createUser, testHooks } from "../helpers";
import { localDate } from "@utils/date";

testHooks();

const taskService = new TaskService(new HeroService());
const service = new RewardService(taskService);
let userId: string;

const today = localDate();

const seedCoins = async (coins: number) => {
  await db.insert(ledgerEntries).values({
    userId,
    entryKey: `seed:${randomUUID()}`,
    source: "task",
    xp: coins * 2,
    coins,
    sphereId: "health",
    date: today,
  });
};

describe("rewards (integration)", () => {
  beforeEach(async () => {
    const user = await createUser();
    userId = user.id;
  });

  it("create + list: пиннинг исключает другие награды", async () => {
    await service.create(userId, {
      title: "Награда A",
      icon: "star",
      cost: 10,
      pinned: true,
    });
    await service.create(userId, {
      title: "Награда B",
      icon: "gift",
      cost: 20,
      pinned: true,
    });

    const list = await service.list(userId);
    expect(list).toHaveLength(2);
    expect(list.filter((reward) => reward.pinned)).toHaveLength(1);
    expect(list.find((reward) => reward.title === "Награда B")?.pinned).toBe(
      true,
    );
  });

  it("claim списывает монеты и создаёт купон", async () => {
    await seedCoins(50);
    await service.create(userId, {
      title: "Кофе",
      icon: "coffee",
      cost: 30,
      pinned: false,
    });
    const [reward] = await db
      .select()
      .from(rewards)
      .where(eq(rewards.userId, userId))
      .limit(1);

    const exchangeId = randomUUID();
    const result = await service.claim(userId, reward!.id, exchangeId);
    expect(result.coupon.cost).toBe(30);
    expect(result.wallet.coins).toBe(20);

    // Повторный claim с тем же exchangeId идемпотентен.
    const replay = await service.claim(userId, reward!.id, exchangeId);
    expect(replay.coupon.id).toBe(exchangeId);
    expect(replay.wallet.coins).toBe(20);
  });

  it("claim без достаточных монет — ошибка 409", async () => {
    await seedCoins(5);
    await service.create(userId, {
      title: "Дорого",
      icon: "gem",
      cost: 100,
      pinned: false,
    });
    const [reward] = await db
      .select()
      .from(rewards)
      .where(eq(rewards.userId, userId))
      .limit(1);

    await expect(
      service.claim(userId, reward!.id, randomUUID()),
    ).rejects.toThrow("Недостаточно монет для обмена.");
  });

  it("claim чужой награды — не найден", async () => {
    await service.create(userId, {
      title: "Моя награда",
      icon: "star",
      cost: 10,
      pinned: false,
    });
    const [reward] = await db
      .select()
      .from(rewards)
      .where(eq(rewards.userId, userId))
      .limit(1);

    const other = await createUser();
    await expect(
      service.claim(other.id, reward!.id, randomUUID()),
    ).rejects.toThrow("Награда не найдена");
  });

  it("list помечает affordable по кошельку", async () => {
    await seedCoins(100);
    await service.create(userId, {
      title: "Дёшево",
      icon: "a",
      cost: 10,
      pinned: false,
    });
    await service.create(userId, {
      title: "Дорого",
      icon: "b",
      cost: 500,
      pinned: false,
    });
    const list = await service.list(userId);
    expect(list.find((r) => r.title === "Дёшево")?.affordable).toBe(true);
    expect(list.find((r) => r.title === "Дорого")?.affordable).toBe(false);
  });

  it("history отдаёт обмены по дате", async () => {
    await seedCoins(50);
    await service.create(userId, {
      title: "К",
      icon: "k",
      cost: 10,
      pinned: false,
    });
    const [reward] = await db
      .select()
      .from(rewards)
      .where(eq(rewards.userId, userId))
      .limit(1);
    await service.claim(userId, reward!.id, randomUUID());

    const history = await service.history(userId);
    expect(history).toHaveLength(1);
    expect(history[0]?.cost).toBe(10);
  });
});
