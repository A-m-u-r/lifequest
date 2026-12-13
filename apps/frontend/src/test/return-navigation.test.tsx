import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppRouter } from "@/app/app-router";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
import { returnDestination, taskReturn } from "@/shared/lib/navigation";
import { renderWithoutRouter } from "./utils";

describe("Возврат на исходный экран", () => {
  it.each([
    ["/settings", "Назад к настройкам"],
    ["/hero", "Назад к профилю"],
  ])("смена спутника из %s", async (start, label) => {
    const actor = userEvent.setup();
    const account = createAccount(
      {
        id: "a",
        email: "anna@example.test",
        name: "Анна",
        role: "USER_FREE",
        heroId: "NOIR",
        onboardingCompleted: true,
      },
      "",
      "",
    );
    saveStore({ session: account.user.id, accounts: [account] });
    window.history.replaceState({}, "", start);
    renderWithoutRouter(<AppRouter />);
    const open = async () =>
      actor.click(
        await screen.findByRole(
          "link",
          { name: "Сменить спутника" },
          { timeout: 3000 },
        ),
      );
    await open();
    await actor.click(
      await screen.findByRole("link", { name: label }, { timeout: 3000 }),
    );
    await waitFor(() => expect(window.location.pathname).toBe(start));
    await open();
    await actor.click(await screen.findByTestId("onboarding-hero-card-OWL"));
    await actor.click(screen.getByTestId("onboarding-hero-submit"));
    await waitFor(() => expect(window.location.pathname).toBe(start));
    expect(readStore().accounts[0].user.heroId).toBe("OWL");
  });
  it.each([
    "",
    "https://example.org",
    "//example.org",
    "/hero/select",
    "/tasks",
  ])("не принимает посторонний адрес %s", (returnTo) => {
    expect(
      returnDestination(
        new URLSearchParams({ returnTo }),
        "/hero",
        "/settings",
      ),
    ).toBe("/hero");
  });
  it("для дел различает переход из Сегодня и прямой вход", () => {
    expect(taskReturn(new URLSearchParams({ returnTo: "/today" })).backTo).toBe(
      "/today",
    );
    expect(taskReturn(new URLSearchParams()).backTo).toBe("/tasks");
  });
});
