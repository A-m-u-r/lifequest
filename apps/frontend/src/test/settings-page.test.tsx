import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import SettingsPage from "@/pages/settings/settings-page/SettingsPage";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
import { renderWithProviders } from "./utils";

describe("Настройки", () => {
  it("сохраняет имя и расписание без смены спутника", async () => {
    const user = userEvent.setup();
    const account = createAccount(
      {
        id: "user",
        email: "user@example.com",
        name: "Лена",
        role: "USER_FREE",
        heroId: "OWL",
        onboardingCompleted: true,
      },
      "",
      "",
    );
    saveStore({ session: account.user.id, accounts: [account] });
    renderWithProviders(<SettingsPage />);
    expect(
      await screen.findByRole("link", { name: "Открыть магазин наград" }),
    ).toHaveAttribute("href", "/rewards");
    await user.click(
      await screen.findByRole("button", { name: "Изменить имя" }),
    );
    const name = screen.getByLabelText(/Имя героя/);
    await user.clear(name);
    await user.type(name, "Я");
    expect(screen.getByRole("button", { name: "Сохранить" })).toBeDisabled();
    await user.type(name, "на");
    await user.click(screen.getByRole("button", { name: "Сохранить" }));
    await waitFor(() =>
      expect(readStore().accounts[0].user).toMatchObject({
        name: "Яна",
        heroId: "OWL",
      }),
    );
    await user.click(
      await screen.findByRole("switch", { name: "Утренний план" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Сохранить напоминания" }),
    );
    await waitFor(() =>
      expect(readStore().accounts[0].notifications).toEqual({
        ...account.notifications,
        morning: !account.notifications.morning,
      }),
    );
  });
  it("выходит из аккаунта по кнопке «Выйти из аккаунта»", async () => {
    const user = userEvent.setup();
    const account = createAccount(
      {
        id: "user",
        email: "user@example.com",
        name: "Лена",
        role: "USER_FREE",
        heroId: "OWL",
        onboardingCompleted: true,
      },
      "",
      "",
    );
    saveStore({ session: account.user.id, accounts: [account] });
    renderWithProviders(<SettingsPage />);

    await user.click(await screen.findByTestId("settings-logout-button"));

    await waitFor(() => expect(readStore().session).toBeUndefined());
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: /Выйти из аккаунта/ }),
      ).not.toBeInTheDocument(),
    );
  });
  it("предлагает гостю авторизоваться и скрывает данные профиля", async () => {
    saveStore({ accounts: [] });
    renderWithProviders(<SettingsPage />);
    expect(
      await screen.findByRole("link", { name: "Войти в аккаунт" }),
    ).toHaveAttribute("href", "/login?redirect=%2Fsettings");
    expect(screen.queryByLabelText(/Имя героя/)).not.toBeInTheDocument();
  });
});
