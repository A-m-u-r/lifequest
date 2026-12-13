import axios from "axios";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { demoAdapter } from "@/shared/api/__mocks__/adapter";
import { createAccount, saveStore } from "@/shared/api/__mocks__/store";
import type { Claim, Completion, Hero, User, Wallet } from "@/shared/api";
import { localDate } from "@/shared/lib/calendar";
import { safeDestination } from "@/shared/lib/navigation";

const client = axios.create({ adapter: demoAdapter });
const user: User = {
  id: "account",
  email: "demo@example.test",
  name: "Демо",
  role: "USER_FREE",
  heroId: "NOIR",
  onboardingCompleted: true,
};
const reward = {
  id: "movie",
  title: "Кино",
  icon: "🎬",
  cost: 100,
  pinned: true,
};

beforeEach(() => {
  const account = createAccount(user, "unused", "");
  account.tasks.push({
    id: "study",
    kind: "quest",
    title: "Прочитать книгу",
    difficulty: "medium",
    sphereId: "study",
    date: localDate(),
  });
  account.ledger.prior = { xp: 90, coins: 100, date: localDate() };
  account.rewards.push(reward);
  saveStore({ accounts: [account], session: user.id });
});

afterEach(() => localStorage.clear());

describe("Игровой прогресс", () => {
  it("начисляет награду один раз, сохраняет её при смене героя и пересчитывает после отмены", async () => {
    const mark = (done: boolean) =>
      client.patch<Completion>("/tasks/study/done", {
        done,
        date: localDate(),
      });

    const first = (await mark(true)).data;
    expect(first.levelUp?.level).toBe(2);
    expect(first.wallet.coins).toBe(120);

    const replay = (await mark(true)).data;
    expect(replay.levelUp).toBeUndefined();
    expect(replay.wallet).toEqual(first.wallet);

    await client.post("/hero/select", { heroId: "OWL" });
    const hero = (await client.get<Hero>("/hero/me")).data;
    expect(hero).toMatchObject({ id: "OWL", level: 2, xp: first.hero.xp });

    const reverted = (await mark(false)).data;
    expect(reverted.hero).toMatchObject({ id: "OWL", level: 1, xp: 90 });
    expect(reverted.wallet.coins).toBe(100);
  });

  it("возвращает тот же купон при повторном обмене и не списывает монеты повторно", async () => {
    const claim = () =>
      client.post<Claim>("/rewards/movie/claim", { exchangeId: "order" });
    const [first, repeated] = await Promise.all([claim(), claim()]);
    expect(repeated.data.coupon).toEqual(first.data.coupon);
    expect((await client.get<Wallet>("/wallet")).data.coins).toBe(0);
    await expect(
      client.post("/rewards/movie/claim", { exchangeId: "another" }),
    ).rejects.toMatchObject({ response: { status: 409 } });
  });

  it("не возвращает дело другого аккаунта по прямой ссылке", async () => {
    const another = createAccount({ ...user, id: "another" }, "unused", "");
    another.tasks.push({
      id: "foreign",
      title: "Личное дело",
      kind: "quest",
      difficulty: "easy",
    });
    const current = createAccount(user, "unused", "");
    saveStore({ accounts: [current, another], session: user.id });
    await expect(client.get("/tasks/foreign")).rejects.toMatchObject({
      response: { status: 404 },
    });
  });
});

describe("Возврат к запрошенному экрану", () => {
  it.each([
    "https://other.example",
    "//other.example",
    "/\\other.example",
    "/tasks/%2F",
    "/tasks/..",
    "/unknown",
  ])("отклоняет %s", (destination) =>
    expect(safeDestination(destination)).toBe("/today"),
  );

  it("сохраняет внутренний маршрут и его параметры", () => {
    expect(safeDestination("/tasks/some-id/edit?source=today#title")).toBe(
      "/tasks/some-id/edit?source=today#title",
    );
  });
});
