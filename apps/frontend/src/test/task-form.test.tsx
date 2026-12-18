import { waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { TaskForm } from "@/features/task-editor/ui/TaskForm";
import { aiService, tasksService } from "@/shared/api";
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
  vi.spyOn(aiService, "estimateTask").mockResolvedValue({
    difficulty: "medium",
    xpReward: 35,
    sphereId: "study",
  });
  const account = createAccount(user, "unused", "");
  saveStore({ accounts: [account], session: user.id });
});

describe("TaskForm (react-hook-form валидация)", () => {
  it("не отправляет форму с пустым названием и показывает ошибку", async () => {
    const createSpy = vi.spyOn(tasksService, "create");
    const onSaved = vi.fn();
    renderWithProviders(<TaskForm onSaved={onSaved} />);

    const submit = screen.getByRole("button", { name: "Добавить" });
    expect(submit).toBeDisabled();
    await userEvent.type(
      screen.getByRole("textbox", { name: /Название/ }),
      "   ",
    );
    expect(submit).toBeDisabled();
    await userEvent.click(submit);

    await waitFor(() =>
      expect(screen.getByText("Введите название.")).toBeInTheDocument(),
    );
    expect(createSpy).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("создаёт дело с валидным названием и закрывает форму", async () => {
    const onSaved = vi.fn();
    renderWithProviders(<TaskForm onSaved={onSaved} />);

    await userEvent.type(
      screen.getByRole("textbox", { name: /Название/ }),
      "  Прочитать главу  ",
    );
    await userEvent.click(screen.getByRole("button", { name: "Добавить" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    const created = readStore().accounts[0]?.tasks.at(-1);
    expect(created?.title).toBe("Прочитать главу");
    expect(created?.date).toBe(localDate());
    expect(created).toMatchObject({
      difficulty: "medium",
      xpReward: 35,
      sphereId: "study",
    });
  });

  it("раскрывает шаблоны по запросу и подставляет выбранный в форму", async () => {
    renderWithProviders(<TaskForm onSaved={vi.fn()} />);
    const toggle = await screen.findByRole("button", {
      name: "Выбрать готовый шаблон",
    });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByTestId("task-template-button-walk")).not.toBeVisible();
    await userEvent.click(toggle);
    await userEvent.click(
      screen.getByRole("button", { name: "Прогуляться 20 минут" }),
    );
    expect(screen.getByRole("textbox", { name: /Название/ })).toHaveValue(
      "Прогуляться 20 минут",
    );
    expect(screen.getByTestId("task-sphere-select")).toHaveValue("health");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("предлагает явный запасной вариант, если ИИ недоступен", async () => {
    vi.mocked(aiService.estimateTask).mockRejectedValueOnce(
      new Error("unavailable"),
    );
    const onSaved = vi.fn();
    renderWithProviders(<TaskForm onSaved={onSaved} />);
    await userEvent.type(
      screen.getByRole("textbox", { name: /Название/ }),
      "Прочитать",
    );
    await userEvent.click(screen.getByRole("button", { name: "Добавить" }));
    expect(
      await screen.findByRole("button", {
        name: "Добавить с базовой наградой 20 XP",
      }),
    ).toBeVisible();
    expect(onSaved).not.toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole("button", { name: "Добавить с базовой наградой 20 XP" }),
    );
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(readStore().accounts[0]?.tasks[0]?.difficulty).toBe("easy");
  });

  it("требует выбрать день повторa для привычки", async () => {
    const onSaved = vi.fn();
    renderWithProviders(<TaskForm kind="habit" onSaved={onSaved} />);

    await userEvent.type(
      screen.getByRole("textbox", { name: /Название/ }),
      "Зарядка",
    );
    for (const day of [1, 2, 3, 4, 5, 6, 0]) {
      await userEvent.click(screen.getByTestId(`task-habit-weekday-${day}`));
    }
    await userEvent.click(screen.getByRole("button", { name: "Добавить" }));

    await waitFor(() =>
      expect(
        screen.getByText("Выберите хотя бы один день."),
      ).toBeInTheDocument(),
    );
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("создаёт ежедневную привычку и связывает её с целью", async () => {
    const store = readStore();
    store.accounts[0]!.goals.push({
      id: "goal",
      title: "Стать выносливее",
      sphereId: "health",
      progress: 0,
      steps: [],
    });
    saveStore(store);
    const onSaved = vi.fn();
    renderWithProviders(<TaskForm kind="habit" onSaved={onSaved} />);

    await userEvent.type(
      screen.getByRole("textbox", { name: /Название/ }),
      "Бегать",
    );
    expect(
      screen.queryByRole("radio", { name: "Один раз" }),
    ).not.toBeInTheDocument();
    const goal = await screen.findByRole("combobox", {
      name: /Связать с целью/,
    });
    await userEvent.selectOptions(goal, "goal");
    await userEvent.click(screen.getByRole("button", { name: "Добавить" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    const task = readStore().accounts[0]?.tasks.at(-1);
    expect(task).toMatchObject({
      title: "Бегать",
      kind: "habit",
      goalId: "goal",
      sphereId: "health",
    });
    expect(task?.weekdays).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });
});

it("с главной создаёт разовое дело на сегодня без выбора даты", async () => {
  const saved = vi.fn();
  renderWithProviders(<TaskForm todayOnly onSaved={saved} />);
  expect(screen.queryByTestId("task-date-input")).not.toBeInTheDocument();
  await userEvent.type(screen.getByTestId("task-form-title-input"), "Зарядка");
  await userEvent.click(screen.getByTestId("task-submit"));
  await waitFor(() => expect(saved).toHaveBeenCalledOnce());
  expect(readStore().accounts[0]?.tasks[0]).toMatchObject({
    title: "Зарядка",
    date: localDate(),
    kind: "quest",
  });
});
