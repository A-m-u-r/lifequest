import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { aiService } from "@/shared/api";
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
  it("редактирует дело в модалке и возвращает на Сегодня", async () => {
    vi.spyOn(aiService, "estimateTask").mockResolvedValueOnce({
      difficulty: "easy",
      xpReward: 20,
      sphereId: "health",
    });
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
    account.tasks.push({
      id: "quest-1",
      title: "Прогулка",
      kind: "quest",
      difficulty: "easy",
      date: "2026-12-14",
    });
    saveStore({ session: account.user.id, accounts: [account] });
    render(<div id="portals" />);
    const path = "/tasks/quest-1?returnTo=%2Ftoday";
    window.history.replaceState({}, "", path);
    renderWithoutRouter(<AppRouter />);
    const edit = await screen.findByRole("button", {
      name: "Изменить: Прогулка",
    });
    expect(screen.queryByRole("link", { name: "Редактировать" })).toBeNull();
    await actor.click(edit);
    const title = await screen.findByDisplayValue("Прогулка");
    await actor.type(title, " в парке");
    await actor.click(screen.getByRole("button", { name: "Сохранить" }));
    await screen.findByRole("heading", { name: "Прогулка в парке" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(window.location.pathname + window.location.search).toBe(path);
    const back = within(screen.getByRole("main")).getByRole("link", {
      name: "Сегодня",
    });
    expect(back.textContent).toBe("");
    await actor.click(back);
    await waitFor(() => expect(window.location.pathname).toBe("/today"));
  });
  it("для дел различает переход из Сегодня и прямой вход", () => {
    expect(taskReturn(new URLSearchParams({ returnTo: "/today" })).backTo).toBe(
      "/today",
    );
    expect(taskReturn(new URLSearchParams()).backTo).toBe("/tasks");
  });
});
