import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { Route, Routes } from "react-router";
import GoalDetailsPage from "@/pages/goals/goal-details-page/GoalDetailsPage";
import { aiService, tasksService } from "@/shared/api";
import type { User } from "@/shared/api";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
import { localDate } from "@/shared/lib/calendar";
import { createTestQueryClient, Providers } from "./utils";

const user: User = {
  id: "account",
  email: "demo@example.test",
  name: "Демо",
  role: "USER_FREE",
  heroId: "NOIR",
  onboardingCompleted: true,
};

beforeEach(() => {
  vi.spyOn(aiService, "estimateTask").mockResolvedValue({
    difficulty: "easy",
    xpReward: 20,
    sphereId: "health",
  });
  const account = createAccount(user, "unused", "");
  account.goals.push({
    id: "goal",
    title: "Стать выносливее",
    sphereId: "health",
    progress: 0,
    steps: [],
  });
  saveStore({ accounts: [account], session: user.id });
});

it("создаёт ежедневное дело из цели и показывает его среди дел на сегодня", async () => {
  render(<div id="portals" />);
  render(
    <Providers client={createTestQueryClient()} route="/goals/goal">
      <Routes>
        <Route path="/goals/:id" element={<GoalDetailsPage />} />
      </Routes>
    </Providers>,
  );
  await userEvent.click(
    await screen.findByRole("button", { name: /Добавить вручную/ }),
  );
  await userEvent.type(
    await screen.findByRole("textbox", { name: /Название/ }),
    "Бегать",
  );
  await userEvent.click(screen.getByRole("button", { name: "Добавить" }));

  await screen.findByText("Бегать");
  const habit = readStore().accounts[0]?.tasks[0];
  expect(habit).toMatchObject({
    goalId: "goal",
    sphereId: "health",
    kind: "habit",
  });
  expect((await tasksService.getToday(localDate())).items).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: habit?.id, title: "Бегать" }),
    ]),
  );
  await userEvent.click(screen.getByRole("checkbox", { name: "Бегать" }));
  await waitFor(() =>
    expect(
      readStore().accounts[0]?.ledger[`task:${habit!.id}:${localDate()}`],
    ).toBeDefined(),
  );
});

it("даёт проверить предложенный план до добавления в существующую цель", async () => {
  vi.spyOn(aiService, "planGoal").mockResolvedValueOnce({
    sphereId: "health",
    steps: [
      {
        title: "Пробежать первый километр",
        difficulty: "medium",
        xpReward: 40,
      },
    ],
    habits: [
      {
        title: "Бегать",
        difficulty: "easy",
        xpReward: 20,
        frequency: "three_per_week",
      },
    ],
  });
  render(<div id="portals" />);
  render(
    <Providers client={createTestQueryClient()} route="/goals/goal">
      <Routes>
        <Route path="/goals/:id" element={<GoalDetailsPage />} />
      </Routes>
    </Providers>,
  );
  await userEvent.click(
    await screen.findByRole("button", { name: /Составить план с ИИ/ }),
  );
  expect(await screen.findByText("Пробежать первый километр")).toBeVisible();
  expect(readStore().accounts[0]?.goals[0]?.steps).toHaveLength(0);
  await userEvent.click(screen.getByRole("checkbox", { name: "Бегать" }));
  await userEvent.click(
    screen.getByRole("button", { name: "Добавить в цель" }),
  );
  await waitFor(() =>
    expect(readStore().accounts[0]?.goals[0]?.steps).toHaveLength(1),
  );
  expect(readStore().accounts[0]?.tasks).toHaveLength(0);
  await waitFor(() =>
    expect(screen.queryByText(/Составить план с ИИ/)).not.toBeInTheDocument(),
  );
  expect(screen.queryByText(/ИИ предложит план/)).not.toBeInTheDocument();
});

it("добавляет, изменяет и убирает личную награду у существующей цели", async () => {
  render(<div id="portals" />);
  render(
    <Providers client={createTestQueryClient()} route="/goals/goal">
      <Routes>
        <Route path="/goals/:id" element={<GoalDetailsPage />} />
      </Routes>
    </Providers>,
  );
  await userEvent.click(
    await screen.findByRole("button", { name: "Добавить награду" }),
  );
  const reward = await screen.findByRole("textbox", {
    name: "Чем ты себя порадуешь?",
  });
  await userEvent.type(reward, "Поход в кино");
  await userEvent.click(screen.getByRole("button", { name: "Сохранить" }));
  expect(await screen.findByText("Поход в кино")).toBeVisible();
  expect(readStore().accounts[0]?.goals[0]?.grandReward).toBe("Поход в кино");

  await userEvent.click(
    screen.getByRole("button", { name: "Изменить награду" }),
  );
  const changed = await screen.findByRole("textbox", {
    name: "Чем ты себя порадуешь?",
  });
  await userEvent.clear(changed);
  await userEvent.type(changed, "Выходной за городом");
  await userEvent.click(screen.getByRole("button", { name: "Сохранить" }));
  expect(await screen.findByText("Выходной за городом")).toBeVisible();

  await userEvent.click(
    screen.getByRole("button", { name: "Изменить награду" }),
  );
  await userEvent.clear(
    await screen.findByRole("textbox", { name: "Чем ты себя порадуешь?" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Сохранить" }));
  await screen.findByRole("button", { name: "Добавить награду" });
  expect(readStore().accounts[0]?.goals[0]?.grandReward).toBeUndefined();
});

it("позволяет изменить и удалить цель, сохранив привязанную привычку", async () => {
  const store = readStore();
  const account = store.accounts[0]!;
  account.tasks.push({
    id: "habit",
    goalId: "goal",
    kind: "habit",
    title: "Бег",
    sphereId: "health",
    difficulty: "easy",
    weekdays: [1],
  });
  account.ledger["goal:goal"] = {
    xp: 50,
    coins: 25,
    date: localDate(),
    sphereId: "health",
  };
  saveStore(store);
  render(<div id="portals" />);
  render(
    <Providers client={createTestQueryClient()} route="/goals/goal">
      <Routes>
        <Route path="/goals/:id" element={<GoalDetailsPage />} />
        <Route path="/goals" element={<p>Список целей</p>} />
      </Routes>
    </Providers>,
  );
  expect(await screen.findByText("Бег")).toBeVisible();
  expect(screen.queryByText(/ИИ предложит план/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Составить план с ИИ/)).not.toBeInTheDocument();
  await userEvent.click(
    screen.getByRole("button", { name: "Действия с целью" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Изменить цель" }));
  const title = await screen.findByRole("textbox", { name: /Название цели/ });
  await userEvent.clear(title);
  await userEvent.type(title, "Пробежать марафон");
  await userEvent.click(
    screen.getByRole("button", { name: "Сохранить изменения" }),
  );
  expect(
    await screen.findByRole("heading", { name: "Пробежать марафон" }),
  ).toBeVisible();
  await userEvent.click(
    screen.getByRole("button", { name: "Действия с целью" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Удалить цель" }));
  expect(screen.getByText(/Привычки останутся/)).toBeVisible();
  await userEvent.click(screen.getByTestId("action-dialog-confirm"));
  expect(await screen.findByText("Список целей")).toBeVisible();
  const result = readStore().accounts[0]!;
  expect(result.goals).toHaveLength(0);
  expect(result.tasks[0]).toMatchObject({ title: "Бег" });
  expect(result.tasks[0]?.goalId).toBeUndefined();
  expect(result.ledger["goal:goal"]?.xp).toBe(50);
});
