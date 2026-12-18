import { screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { AppLayout } from "@/app/layouts/app-layout/AppLayout";
import { createAccount, saveStore } from "@/shared/api/__mocks__/store";
import { renderWithProviders } from "./utils";

it("скрывает магазин из основной навигации и оставляет баланс монет", async () => {
  const account = createAccount(
    {
      id: "user",
      email: "user@example.test",
      name: "Лена",
      role: "USER_FREE",
      heroId: "NOIR",
      onboardingCompleted: true,
    },
    "",
    "",
  );
  saveStore({ session: account.user.id, accounts: [account] });
  renderWithProviders(<AppLayout />);

  expect(screen.queryByText("Демо")).not.toBeInTheDocument();
  const nav = screen.getByRole("navigation", { name: "Основные разделы" });
  expect(within(nav).getAllByRole("link")).toHaveLength(3);
  expect(
    within(nav).queryByRole("link", { name: "Награды" }),
  ).not.toBeInTheDocument();
  expect(await screen.findByTestId("app-coins-balance")).not.toHaveAttribute(
    "href",
  );
});
