import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it } from "vitest";
import RewardsShopPage from "@/pages/rewards/rewards-shop-page/RewardsShopPage";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
import { renderWithProviders } from "./utils";

beforeEach(() => {
  const account = createAccount(
    {
      id: "account",
      email: "demo@example.test",
      name: "Демо",
      role: "USER_FREE",
      heroId: "NOIR",
      onboardingCompleted: true,
    },
    "unused",
    "",
  );
  saveStore({ accounts: [account], session: account.user.id });
});

it("открывает идею награды с заполненными полями и сохраняет после подтверждения", async () => {
  render(<div id="portals" />);
  renderWithProviders(<RewardsShopPage />);
  await userEvent.click(
    await screen.findByRole("button", { name: /Кофе и десерт/ }),
  );
  const dialog = await screen.findByRole("dialog", { name: "Новая награда" });
  expect(
    within(dialog).getByRole("textbox", { name: /Название награды/ }),
  ).toHaveValue("Кофе и десерт");
  expect(within(dialog).getByRole("spinbutton")).toHaveValue(40);
  expect(readStore().accounts[0]?.rewards).toHaveLength(0);
  await userEvent.click(
    within(dialog).getByRole("button", { name: "Сохранить" }),
  );
  expect(await screen.findByText("Кофе и десерт")).toBeVisible();
  expect(readStore().accounts[0]?.rewards[0]).toMatchObject({
    title: "Кофе и десерт",
    cost: 40,
    icon: "☕",
  });
});
