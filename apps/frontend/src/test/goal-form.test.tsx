import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { GoalForm } from "@/features/goal-editor";
import { aiService } from "@/shared/api";
import type { User } from "@/shared/api";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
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
  vi.spyOn(aiService, "planGoal").mockResolvedValue({
    sphereId: "health",
    steps: [
      { title: "Определить цель", difficulty: "easy", xpReward: 20 },
      { title: "Проверить прогресс", difficulty: "medium", xpReward: 35 },
    ],
    habits: [
      {
        title: "Ходить пешком",
        frequency: "daily",
        difficulty: "easy",
        xpReward: 15,
      },
    ],
  });
  saveStore({
    accounts: [createAccount(user, "unused", "")],
    session: user.id,
  });
});

it("предлагает проверить план ИИ и сохраняет выбранные пункты", async () => {
  const onSaved = vi.fn();
  renderWithProviders(<GoalForm onSaved={onSaved} />);
  await userEvent.type(
    screen.getByRole("textbox", { name: /Название цели/ }),
    "Больше двигаться",
  );
  await userEvent.type(
    screen.getByRole("textbox", { name: /Личная награда/ }),
    "Поездка за город",
  );
  await userEvent.click(screen.getByRole("button", { name: "Составить план" }));
  expect(await screen.findByText("Определить цель")).toBeVisible();
  expect(readStore().accounts[0]?.goals).toHaveLength(0);
  await userEvent.click(screen.getByRole("button", { name: "Назад" }));
  expect(screen.getByRole("textbox", { name: /Личная награда/ })).toHaveValue(
    "Поездка за город",
  );
  await userEvent.click(screen.getByRole("button", { name: "Составить план" }));
  await screen.findByText("Определить цель");
  await userEvent.click(
    screen.getByRole("checkbox", { name: "Проверить прогресс" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Создать цель" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalled());
  expect(readStore().accounts[0]?.goals[0]).toMatchObject({
    title: "Больше двигаться",
    sphereId: "health",
    grandReward: "Поездка за город",
  });
  expect(readStore().accounts[0]?.goals[0]?.deadline).toBeUndefined();
  expect(readStore().accounts[0]?.goals[0]?.steps).toHaveLength(1);
  expect(readStore().accounts[0]?.tasks[0]).toMatchObject({
    title: "Ходить пешком",
    xpReward: 15,
    goalId: readStore().accounts[0]?.goals[0]?.id,
  });
});

it("создаёт цель с планом без личной награды", async () => {
  const onSaved = vi.fn();
  renderWithProviders(<GoalForm onSaved={onSaved} />);
  await userEvent.type(
    screen.getByRole("textbox", { name: /Название цели/ }),
    "Выучить Python",
  );
  await userEvent.click(screen.getByRole("button", { name: "Составить план" }));
  await userEvent.click(
    await screen.findByRole("button", { name: "Создать цель" }),
  );
  await waitFor(() => expect(onSaved).toHaveBeenCalled());
  expect(readStore().accounts[0]?.goals[0]?.grandReward).toBeUndefined();
});
