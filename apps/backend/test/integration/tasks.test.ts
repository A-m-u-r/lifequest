import { beforeEach, describe, expect, it } from "vitest";
import {
  db,
  goals,
  tasks,
  ledgerEntries,
  rewards,
  userSettings,
} from "@repo/database";
import { eq } from "drizzle-orm";
import { HeroService, TASK_XP, LEVEL_SIZE } from "@modules/hero/hero.service";
import { TaskService } from "@modules/task/task.service";
import { createUser, testHooks } from "../helpers";
import { localDate } from "@utils/date";

testHooks();

const heroService = new HeroService();
const taskService = new TaskService(heroService);

let userId: string;
const today = localDate();

const createTask = async (overrides?: {
  title?: string;
  kind?: "quest" | "habit";
  difficulty?: "easy" | "medium" | "hard";
  date?: string;
  weekdays?: number[];
}) => {
  const [row] = await db
    .insert(tasks)
    .values({
      userId,
      title: overrides?.title ?? "Дело",
      kind: overrides?.kind ?? "quest",
      difficulty: overrides?.difficulty ?? "easy",
      sphereId: "health",
      date: overrides?.date ?? today,
      weekdays: overrides?.weekdays ?? null,
    })
    .returning();
  if (!row) throw new Error("Не удалось создать дело");
  return row;
};

describe("hero + tasks (integration)", () => {
  beforeEach(async () => {
    const user = await createUser();
    userId = user.id;
  });

  it("hero.me отдаёт профиль с уровнем 1 и цитатой", async () => {
    const hero = await heroService.me(userId);
    expect(hero.level).toBe(1);
    expect(hero.xp).toBe(0);
    expect(hero.xpToNext).toBe(LEVEL_SIZE);
    expect(hero.state).toBe("idle");
    expect(hero.quote).toBeTruthy();
    expect(hero.stats).toHaveLength(6);
  });

  it("toggleDone начисляет XP и монеты (coins = floor(xp/2))", async () => {
    const task = await createTask({ difficulty: "medium" });
    const result = await taskService.toggleDone(userId, task.id, true);

    expect(result.task.done).toBe(true);
    const mediumXp = TASK_XP.medium ?? 40;
    expect(result.wallet.coins).toBe(Math.floor(mediumXp / 2));
    expect(result.hero.xp).toBe(mediumXp);
    expect(result.hero.state).toBe("happy");

    // Повторное снятие откатывает начисление.
    const undone = await taskService.toggleDone(userId, task.id, false);
    expect(undone.wallet.coins).toBe(0);
    expect(undone.hero.xp).toBe(0);
  });

  it("начисляет указанную ИИ награду за выполнение", async () => {
    const task = await taskService.create(userId, {
      title: "Практика",
      kind: "quest",
      difficulty: "medium",
      xpReward: 37,
      date: today,
    });
    const done = await taskService.toggleDone(userId, task.id, true);
    expect(done.task.xpReward).toBe(37);
    expect(done.hero.xp).toBe(37);
    expect(done.wallet.coins).toBe(18);
  });

  it("toggleDone возвращает levelUp при переходе уровня", async () => {
    // Накапливаем XP вручную до 90, чтобы дело easy (20 XP) подняло уровень.
    await db.insert(ledgerEntries).values({
      userId,
      entryKey: `seed:${userId}`,
      source: "task",
      xp: 90,
      coins: 45,
      sphereId: "health",
      date: today,
    });
    const task = await createTask({ title: "Финальное дело" });
    const result = await taskService.toggleDone(userId, task.id, true);
    const easyXp = TASK_XP.easy ?? 20;
    expect(result.levelUp).toEqual({
      level: 2,
      xp: easyXp,
      coins: Math.floor(easyXp / 2),
    });
    expect(result.hero.level).toBe(2);
  });

  it("dayComplete срабатывает при ≥3 выполненных делах и только один раз", async () => {
    const first = await createTask({ title: "Д1" });
    const second = await createTask({ title: "Д2" });
    const third = await createTask({ title: "Д3" });

    await taskService.toggleDone(userId, first.id, true);
    const secondResult = await taskService.toggleDone(userId, second.id, true);
    expect(secondResult.dayComplete).toBe(false);

    const thirdResult = await taskService.toggleDone(userId, third.id, true);
    expect(thirdResult.dayComplete).toBe(true);

    // Второй день подряд не отпразднуется заново (celebratedDates).
    const [settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    expect(settings?.celebratedDates).toContain(today);

    const fourth = await createTask({ title: "Д4" });
    const fourthResult = await taskService.toggleDone(userId, fourth.id, true);
    expect(fourthResult.dayComplete).toBe(false);
  });

  it("habit учитывает weekday и дату", async () => {
    const weekdayOf = new Date(`${today}T12:00:00`).getDay();
    const habit = await createTask({
      title: "Привычка",
      kind: "habit",
      weekdays: [weekdayOf, (weekdayOf + 1) % 7],
    });
    const done = await taskService.toggleDone(userId, habit.id, true, today);
    expect(done.task.done).toBe(true);

    const list = await taskService.list(userId, "habit", today);
    expect(list).toHaveLength(1);
    expect(list[0]?.done).toBe(true);

    // На день без этого weekday привычка не показывается.
    const otherDay = localDate(new Date(Date.now() + 86_400_000));
    const otherWeekday = new Date(`${otherDay}T12:00:00`).getDay();
    if (![weekdayOf, (weekdayOf + 1) % 7].includes(otherWeekday)) {
      const todayOther = await taskService.today(userId, otherDay);
      expect(
        todayOther.items.find((item) => item.id === habit.id),
      ).toBeUndefined();
    }
  });

  it("связывает привычку с целью, учитывает повторы по датам и сферу", async () => {
    const [goal] = await db
      .insert(goals)
      .values({
        userId,
        title: "Стать выносливее",
        sphereId: "health",
      })
      .returning();
    const habit = await taskService.create(userId, {
      title: "Бегать",
      kind: "habit",
      difficulty: "easy",
      goalId: goal!.id,
      weekdays: [0, 1, 2, 3, 4, 5, 6],
    });
    expect(habit).toMatchObject({ goalId: goal!.id, sphereId: "health" });

    await taskService.toggleDone(userId, habit.id, true, today);
    const nextDay = localDate(new Date(Date.now() + 86_400_000));
    expect((await taskService.get(userId, habit.id, today)).done).toBe(true);
    expect((await taskService.get(userId, habit.id, nextDay)).done).toBe(false);
    expect(
      (await heroService.me(userId)).stats.find(
        (stat) => stat.label === "Здоровье",
      )?.value,
    ).toBe(20);

    await taskService.edit(userId, habit.id, {
      title: "Бегать",
      kind: "habit",
      difficulty: "easy",
      goalId: goal!.id,
      sphereId: "study",
      weekdays: [0, 1, 2, 3, 4, 5, 6],
    });
    const hero = await heroService.me(userId);
    expect(hero.stats.find((stat) => stat.label === "Здоровье")?.value).toBe(0);
    expect(hero.stats.find((stat) => stat.label === "Интеллект")?.value).toBe(
      20,
    );

    const other = await createUser();
    await expect(
      taskService.create(other.id, {
        title: "Чужая цель",
        kind: "habit",
        difficulty: "easy",
        goalId: goal!.id,
        weekdays: [1],
      }),
    ).rejects.toThrow("Цель не найдена");
  });

  it("не обрезает опыт характеристики после 100 XP", async () => {
    await db.insert(ledgerEntries).values({
      userId,
      entryKey: `stat:${userId}`,
      source: "task",
      xp: 120,
      coins: 60,
      sphereId: "rest",
      date: today,
    });
    expect(
      (await heroService.me(userId)).stats.find(
        (stat) => stat.label === "Отдых",
      ),
    ).toEqual({ label: "Отдых", value: 120, max: 200 });
  });

  it("remove удаляет расписание и сохраняет историю", async () => {
    const task = await createTask({ title: "Удалить" });
    await taskService.toggleDone(userId, task.id, true);
    await taskService.remove(userId, task.id);

    const remaining = await taskService.list(userId);
    expect(remaining.find((item) => item.id === task.id)).toBeUndefined();

    const entries = await db
      .select()
      .from(ledgerEntries)
      .where(eq(ledgerEntries.userId, userId));
    expect(entries.some((entry) => entry.entryKey.includes(task.id))).toBe(
      true,
    );
  });

  it("wallet суммирует книгу и вычитывает обмены", async () => {
    // Начисляем монеты напрямую и проверяем, что они видны в кошельке.
    await db.insert(ledgerEntries).values({
      userId,
      entryKey: `wallet-seed:${userId}`,
      source: "task",
      xp: 20,
      coins: 10,
      sphereId: "health",
      date: today,
    });
    const wallet = await taskService.wallet(userId);
    expect(wallet.coins).toBe(10);
  });

  it("create + edit + get + list проходят полный CRUD", async () => {
    const created = await taskService.create(userId, {
      title: "Созданное дело",
      kind: "quest",
      difficulty: "hard",
      sphereId: "study",
    });
    expect(created.id).toBeTruthy();
    expect(created.xpReward).toBe(50);

    const edited = await taskService.edit(userId, created.id, {
      title: "Отредактированное дело",
      kind: "habit",
      difficulty: "medium",
      weekdays: [1, 3],
    });
    expect(edited.title).toBe("Отредактированное дело");
    expect(edited.kind).toBe("habit");

    const fetched = await taskService.get(userId, created.id);
    expect(fetched.title).toBe("Отредактированное дело");

    const list = await taskService.list(userId, "habit");
    expect(list.map((item) => item.id)).toContain(created.id);
  });

  it("чужое дело недоступно (get/toggle/edit/remove)", async () => {
    const task = await createTask({ title: "Чужое" });
    const other = await createUser();
    await expect(taskService.get(other.id, task.id)).rejects.toThrow(
      "Дело не найдено",
    );
    await expect(
      taskService.toggleDone(other.id, task.id, true),
    ).rejects.toThrow("Дело не найдено");
    await expect(
      taskService.edit(other.id, task.id, {
        title: "X",
        kind: "quest",
        difficulty: "easy",
      }),
    ).rejects.toThrow("Дело не найдено");
    await expect(taskService.remove(other.id, task.id)).rejects.toThrow(
      "Дело не найдено",
    );
  });

  it("today учитывает pinned-награду и reducedLoad", async () => {
    await db.insert(rewards).values({
      userId,
      title: "Целевая награда",
      icon: "trophy",
      cost: 999,
      pinned: true,
      description: null,
    });
    await taskService.create(userId, {
      title: "Дело для reduced load",
      kind: "quest",
      difficulty: "easy",
    });

    let todayView = await taskService.today(userId);
    expect(todayView.goalOfTheWeek?.title).toBe("Целевая награда");
    expect(todayView.dailyTarget).toBeUndefined();

    // reducedLoad живёт в настройках — переключается через StreakService.
    const { StreakService } = await import("@modules/streak/streak.service");
    await new StreakService().setReducedLoad(userId, true);
    todayView = await taskService.today(userId);
    expect(todayView.dailyTarget).toBe(1);
  });
});
