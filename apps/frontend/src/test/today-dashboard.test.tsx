import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { TodayDashboard } from "@/widgets/today-dashboard";
import type { User } from "@/shared/api";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
import { localDate } from "@/shared/lib/calendar";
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
    expect(screen.getByTestId("task-add-button-quest")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getAllByText("Разминка").length).toBeGreaterThan(0),
    );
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
