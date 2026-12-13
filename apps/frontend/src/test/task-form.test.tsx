import { waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { TaskForm } from "@/features/task-editor/ui/TaskForm";
import { tasksService } from "@/shared/api";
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
  saveStore({ accounts: [account], session: user.id });
});

describe("TaskForm (react-hook-form валидация)", () => {
  it("не отправляет форму с пустым названием и показывает ошибку", async () => {
    const createSpy = vi.spyOn(tasksService, "create");
    const onSaved = vi.fn();
    renderWithProviders(<TaskForm onSaved={onSaved} />);

    await userEvent.click(screen.getByRole("button", { name: "Добавить" }));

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
  });

  it("требует выбрать день повторa для привычки", async () => {
    const onSaved = vi.fn();
    renderWithProviders(<TaskForm kind="habit" onSaved={onSaved} />);

    await userEvent.type(
      screen.getByRole("textbox", { name: /Название/ }),
      "Зарядка",
    );
    await userEvent.click(screen.getByRole("button", { name: "Добавить" }));

    await waitFor(() =>
      expect(
        screen.getByText("Выберите хотя бы один день."),
      ).toBeInTheDocument(),
    );
    expect(onSaved).not.toHaveBeenCalled();
  });
});
