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
    { name: /Друзья и челленджи, новых приглашений: 1/ },
    { timeout: 4000 },
  );
  await user.click(link);
  await user.click(await screen.findByRole("button", { name: "Вступить" }));
  expect(await screen.findByText("Участвую")).toBeVisible();
  expect(readStore().party?.groups[0].seats[1].accepted).toBe(true);
  await user.click(
    within(screen.getByRole("main")).getByRole("link", { name: "Сегодня" }),
  );
  await waitFor(() => expect(window.location.pathname).toBe("/today"));
  expect(
    await screen.findByRole("link", { name: "Друзья и челленджи" }),
  ).toBeVisible();
}, 10000);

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
  await user.type(
    screen.getByLabelText(/Общая цель/),
    "Пробежка{Enter}До воскресенья",
  );
  await user.click(screen.getByRole("button", { name: "Создать челлендж" }));
  await user.click(await screen.findByText("Пригласить друзей"));
  expect(readStore().party?.groups[0].title).toBe("Пробежка\nДо воскресенья");
  await user.click(screen.getByRole("button", { name: "Пригласить" }));
  expect(await screen.findByText("Ждём ответа")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Завершить для всех" }));
  expect(await screen.findByRole("dialog")).toBeVisible();
  expect(readStore().party?.groups).toHaveLength(1);
  await user.click(screen.getByRole("button", { name: "Завершить" }));
  await waitFor(() => expect(readStore().party?.groups).toHaveLength(0));
}, 10000);
