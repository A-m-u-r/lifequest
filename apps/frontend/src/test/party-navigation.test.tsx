import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { AppRouter } from "@/app/app-router";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
import { renderWithoutRouter } from "./utils";

it("открывает приглашение с главной, позволяет вступить и возвращает на Сегодня", async () => {
  const user = userEvent.setup();
  const accounts = ["Анна", "Пётр"].map((name, i) =>
    createAccount(
      {
        id: String(i),
        name,
        email: i + "@example.test",
        role: "USER_FREE",
        heroId: "NOIR",
        onboardingCompleted: true,
      },
      "",
      "",
    ),
  );
  saveStore({
    session: "0",
    accounts,
    party: {
      links: [{ id: "f", sender: "1", recipient: "0", accepted: true }],
      groups: [
        {
          id: "c",
          title: "Пробежка",
          owner: "1",
          seats: [
            { id: "1", accepted: true },
            { id: "0", accepted: false },
          ],
        },
      ],
    },
  });
  window.history.replaceState({}, "", "/today");
  renderWithoutRouter(<AppRouter />);
  const link = await screen.findByRole(
    "link",
    { name: /Друзья, новых приглашений: 1/ },
    { timeout: 4000 },
  );
  await user.click(link);
  await user.click(await screen.findByRole("button", { name: "Вступить" }));
  expect(await screen.findByText("Участвую")).toBeVisible();
  expect(readStore().party?.groups[0].seats[1].accepted).toBe(true);
  await user.click(
    within(
      screen.getByRole("navigation", { name: "Основные разделы" }),
    ).getByRole("link", { name: "Сегодня" }),
  );
  await waitFor(() => expect(window.location.pathname).toBe("/today"));
  expect(await screen.findByRole("link", { name: "Друзья" })).toBeVisible();
  await user.click(
    await screen.findByRole("button", { name: "Выполнить сегодня" }),
  );
  const undo = await screen.findByRole("button", { name: "Отменить отметку" });
  expect(screen.getByText("1 / 7")).toBeVisible();
  expect(Object.values(readStore().accounts[0].ledger)).toContainEqual(
    expect.objectContaining({ xp: 20, coins: 10 }),
  );
  await waitFor(() => expect(undo).toBeEnabled());
  await user.click(undo);
  expect(await screen.findByText("0 / 7")).toBeVisible();
  expect(readStore().accounts[0].ledger).toEqual(accounts[0].ledger);
  expect(window.location.pathname).toBe("/today");
  await user.click(screen.getByRole("link", { name: "Пробежка" }));
  expect(
    await screen.findByRole("heading", { name: "Пробежка" }),
  ).toBeVisible();
  expect(window.location.pathname).toBe("/challenges/c");
  expect(screen.getByText("Анна (ты)")).toBeVisible();
  expect(screen.getByText("Пётр")).toBeVisible();
  await user.click(
    within(screen.getByRole("main")).getByRole("link", { name: "Сегодня" }),
  );
  await user.click(await screen.findByRole("link", { name: "Друзья" }));
  const challengesTab = await screen.findByRole("radio", { name: "Челленджи" });
  expect(
    screen.queryByRole("link", { name: "Все челленджи" }),
  ).not.toBeInTheDocument();
  await user.click(challengesTab);
  await user.click(await screen.findByRole("link", { name: "Все челленджи" }));
  expect(
    await screen.findByRole("heading", { name: "Активные · 1" }),
  ).toBeVisible();
  await user.click(screen.getByRole("link", { name: "Пробежка" }));
  await user.click(await screen.findByRole("link", { name: "Все челленджи" }));
  expect(
    await screen.findByRole("heading", { name: "Все челленджи" }),
  ).toBeVisible();
}, 16000);

it("принимает друга, создаёт челлендж, приглашает и запрашивает подтверждение завершения", async () => {
  const user = userEvent.setup();
  const accounts = ["Анна", "Пётр"].map((name, i) =>
    createAccount(
      {
        id: String(i),
        name,
        email: i + "@example.test",
        role: "USER_FREE",
        heroId: "NOIR",
        onboardingCompleted: true,
      },
      "",
      "",
    ),
  );
  saveStore({
    session: "0",
    accounts,
    party: {
      links: [{ id: "f", sender: "1", recipient: "0", accepted: false }],
      groups: [],
    },
  });
  window.history.replaceState({}, "", "/party");
  render(<div id="portals" />);
  renderWithoutRouter(<AppRouter />);
  await user.click(await screen.findByRole("button", { name: "Принять" }));
  expect(
    await screen.findByRole("heading", { name: /Мои друзья/ }),
  ).toBeVisible();
  expect(screen.queryByRole("button", { name: "К челленджам" })).toBeNull();
  await user.click(screen.getByRole("radio", { name: "Челленджи" }));
  expect(screen.queryByLabelText(/Общая цель/)).toBeNull();
  await user.click(screen.getByRole("button", { name: "Новый челлендж" }));
  const modal = await screen.findByRole("dialog", { name: "Новый челлендж" });
  await user.type(
    within(modal).getByLabelText(/Общая цель/),
    "Пробежка{Enter}До воскресенья",
  );
  await user.selectOptions(screen.getByRole("combobox"), "race");
  await user.click(screen.getByRole("button", { name: "Создать челлендж" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await user.click(await screen.findByText("Пригласить друзей"));
  expect(readStore().party?.groups[0].mode).toBe("race");
  expect(readStore().party?.groups[0].title).toBe("Пробежка\nДо воскресенья");
  await user.click(screen.getByRole("button", { name: "Пригласить" }));
  expect(await screen.findByText("Ждём ответа")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Завершить для всех" }));
  expect(await screen.findByRole("dialog")).toBeVisible();
  expect(readStore().party?.groups).toHaveLength(1);
  await user.click(screen.getByRole("button", { name: "Завершить" }));
  await waitFor(() => expect(readStore().party?.groups).toHaveLength(0));
}, 10000);

it("по прямой ссылке на скрытый или чужой челлендж предлагает перейти к списку", async () => {
  const account = createAccount(
    {
      id: "a",
      name: "Анна",
      email: "a@example.test",
      role: "USER_FREE",
      heroId: "OWL",
      onboardingCompleted: true,
    },
    "",
    "",
  );
  saveStore({ session: "a", accounts: [account] });
  window.history.replaceState(
    {},
    "",
    "/challenges/missing?returnTo=https%3A%2F%2Fexample.org",
  );
  renderWithoutRouter(<AppRouter />);
  render(<div id="portals" />);
  const link = await screen.findByRole("link", { name: "К списку" });
  expect(link).toHaveAttribute("href", "/challenges");
  await userEvent.click(link);
  expect(await screen.findByText("Пока нет челленджей")).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "Новый челлендж" }));
  expect(window.location.pathname).toBe("/challenges");
  expect(
    await screen.findByRole("dialog", { name: "Новый челлендж" }),
  ).toBeVisible();
  expect(
    await screen.findByRole("button", { name: "Создать челлендж" }),
  ).toBeDisabled();
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(window.location.pathname).toBe("/challenges");
});
