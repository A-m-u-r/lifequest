import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { TodayDashboard } from "@/widgets/today-dashboard";
import type { User } from "@/shared/api";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
import { localDate, shiftDate } from "@/shared/lib/calendar";
import { renderWithProviders } from "./utils";

const user: User = {
  id: "account",
  email: "demo@example.test",
  name: "Демо",
  role: "USER_FREE",
  heroId: "NOIR",
  onboardingCompleted: true,
};

beforeEach(() => {
  const account = createAccount(user, "unused", "");
  account.tasks.push({
    id: "task-1",
    title: "Разминка",
    kind: "quest",
    difficulty: "easy",
    date: localDate(),
  });
  saveStore({ accounts: [account], session: user.id });
});

describe("TodayDashboard (S01 по roadmap)", () => {
  it("показывает заголовок, действие создания и панель следующего шага", async () => {
    renderWithProviders(<TodayDashboard />);

    expect(
      screen.getByRole("heading", { name: "Сегодня" }),
    ).toBeInTheDocument();
    // Действие создания стало кнопкой модалки (AddTaskButton), а не ссылкой.
    expect(
      await screen.findByTestId("task-add-button-quest"),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getAllByText("Разминка").length).toBeGreaterThan(0),
    );
  });

  it("предлагает создать дело и перейти к привычкам, если день пуст", async () => {
    const store = readStore();
    store.accounts[0].tasks = [];
    saveStore(store);
    renderWithProviders(<TodayDashboard />);
    expect(await screen.findByText("Пока нет дел на сегодня")).toBeVisible();
    expect(screen.getByRole("button", { name: "Добавить дело" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Добавить привычку" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Привычки" })).toHaveAttribute(
      "href",
      expect.stringContaining("/habits"),
    );
    expect(
      screen.queryByText("Добавь первое дело на сегодня."),
    ).not.toBeInTheDocument();
  });

  it("показывает запланированную привычку в дне как повтор", async () => {
    const store = readStore();
    store.accounts[0].tasks = [
      {
        id: "habit",
        title: "Бег",
        kind: "habit",
        difficulty: "easy",
        weekdays: [0, 1, 2, 3, 4, 5, 6],
      },
    ];
    saveStore(store);
    renderWithProviders(<TodayDashboard />);
    expect(
      await screen.findByRole("link", { name: /Бег.*Привычка/ }),
    ).toBeVisible();
  });

  it("отдельно показывает невыполненные дела за прошлые дни", async () => {
    const store = readStore();
    const yesterday = shiftDate(localDate(), -1);
    store.accounts[0].tasks.push(
      {
        id: "old",
        title: "Старое дело",
        kind: "quest",
        difficulty: "easy",
        date: yesterday,
      },
      {
        id: "old-done",
        title: "Завершённое старое дело",
        kind: "quest",
        difficulty: "easy",
        date: yesterday,
      },
    );
    store.accounts[0].ledger["task:old-done"] = {
      date: yesterday,
      xp: 20,
      coins: 10,
    };
    saveStore(store);
    renderWithProviders(<TodayDashboard />);
    expect(
      await screen.findByRole("heading", { name: "Запланировано раньше" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: /Старое дело/ })).toHaveAttribute(
      "href",
      expect.stringContaining("returnTo=%2Ftoday"),
    );
    expect(
      screen.queryByText("Завершённое старое дело"),
    ).not.toBeInTheDocument();
    expect(
      readStore().accounts[0].tasks.find((task) => task.id === "old")?.date,
    ).toBe(yesterday);
  });

  it("показывает выбранного спутника и прогресс без переключателей", async () => {
    const store = readStore();
    const account = store.accounts[0];
    account.user.heroId = "OWL";
    account.ledger["task:task-1"] = { date: localDate(), xp: 20, coins: 10 };
    saveStore(store);
    renderWithProviders(<TodayDashboard />);

    expect(await screen.findByRole("heading", { name: "Сова" })).toBeVisible();
    expect(screen.getByTestId("hero-progress-ring")).toHaveTextContent(
      "20 / 100 XP",
    );
    expect(
      screen.queryByRole("group", { name: "Выбор спутника" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Нуар|Сова|Зефир/ }),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByRole("checkbox", { name: "Разминка" }),
    ).toBeChecked();
  });
});
