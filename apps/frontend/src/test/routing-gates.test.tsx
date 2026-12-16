import { act, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import type { User } from "@/shared/api";
import { createAccount, saveStore } from "@/shared/api/__mocks__/store";
import { AppRouter } from "@/app/app-router";
import { clearOnboardingDraft } from "@/features/onboarding-draft";
import { renderWithoutRouter } from "./utils";

const demoUser: User = {
  id: "account",
  email: "demo@example.test",
  name: "Демо",
  role: "USER_FREE",
  heroId: "NOIR",
  onboardingCompleted: true,
};

beforeEach(() => {
  clearOnboardingDraft();
});

describe("маршрутизация WorkspaceGate/ProGate", () => {
  it("гость на защищённом маршруте уходит на /welcome с redirect", async () => {
    saveStore({ accounts: [] });
    window.history.replaceState({}, "", "/tasks");

    await act(async () => {
      renderWithoutRouter(<AppRouter />);
      await new Promise((r) => setTimeout(r, 100));
    });

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: /LifeQuest/i }),
      ).toBeInTheDocument(),
    );
    expect(window.location.search).toContain("redirect");
  });

  it("пользователь с незавершённым онбордингом направляется к первому шагу", async () => {
    const account = createAccount(
      { ...demoUser, onboardingCompleted: false },
      "unused",
      "",
    );
    saveStore({ accounts: [account], session: account.user.id });
    window.history.replaceState({}, "", "/today");

    await act(async () => {
      renderWithoutRouter(<AppRouter />);
      await new Promise((r) => setTimeout(r, 300));
    });

    await waitFor(
      () =>
        expect(
          screen.getByRole("heading", { name: /спутник/i }),
        ).toBeInTheDocument(),
      { timeout: 3000 },
    );
    expect(window.location.pathname).toBe("/onboarding/select-hero");
  });

  it("FREE-пользователь на PRO-маршруте получает редирект на /pro с returnTo", async () => {
    const account = createAccount(demoUser, "unused", "");
    saveStore({ accounts: [account], session: account.user.id });
    window.history.replaceState({}, "", "/hero/customize");

    renderWithoutRouter(<AppRouter />);

    await waitFor(() =>
      expect(window.location.pathname.startsWith("/pro")).toBe(true),
    );
    expect(new URLSearchParams(window.location.search).get("returnTo")).toBe(
      "/hero/customize",
    );
  });

  it("авторизованный пользователь попадает в рабочее пространство", async () => {
    const account = createAccount(demoUser, "unused", "");
    saveStore({ accounts: [account], session: account.user.id });
    window.history.replaceState({}, "", "/");

    await act(async () => {
      renderWithoutRouter(<AppRouter />);
      await new Promise((r) => setTimeout(r, 300));
    });

    await waitFor(
      () =>
        expect(
          screen.getByRole("heading", { name: "Сегодня", level: 1 }),
        ).toBeInTheDocument(),
      { timeout: 3000 },
    );
    expect(window.location.pathname).toBe("/today");
  });
});
