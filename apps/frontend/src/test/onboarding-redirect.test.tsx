import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppRouter } from "@/app/app-router";
import {
  clearOnboardingDraft,
  saveOnboardingDraft,
  readOnboardingDraft,
} from "@/features/onboarding-draft";
import { authService, heroService, type User } from "@/shared/api";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
import { renderWithoutRouter } from "./utils";

const user: User = {
  id: "first",
  email: "first@example.test",
  name: "Тест",
  role: "USER_FREE",
  onboardingCompleted: false,
};
function open(path: string) {
  window.history.replaceState({}, "", path);
  return renderWithoutRouter(<AppRouter />);
}
beforeEach(() => {
  clearOnboardingDraft();
  saveStore({ accounts: [createAccount(user, "", "")], session: user.id });
});
afterEach(() => {
  vi.mocked(authService.me).mockRestore?.();
  vi.mocked(heroService.onboard).mockRestore?.();
  clearOnboardingDraft();
});

it("после Готово не возвращает на выбор героя при медленном /auth/me", async () => {
  const actor = userEvent.setup();
  saveOnboardingDraft("hero", ["OWL"]);
  saveOnboardingDraft("spheres", ["health"]);
  open("/onboarding/setup-spheres?redirect=%2Fhabits%3FreturnTo%3D%252Ftoday");
  await actor.click(await screen.findByTestId("onboarding-quest-toggle-walk"));
  await screen.findByRole("button", { name: "Готово" });
  vi.spyOn(authService, "me").mockImplementation(() => new Promise(() => {}));
  await actor.click(screen.getByTestId("onboarding-spheres-next"));
  await waitFor(() =>
    expect(window.location.pathname + window.location.search).toBe(
      "/habits?returnTo=%2Ftoday",
    ),
  );
  expect(readStore().accounts[0]?.tasks).toHaveLength(1);
  expect(readOnboardingDraft("hero")).toEqual([]);
});
it.each(["select-hero", "setup-spheres", "first-quests"])(
  "завершённая настройка пропускает %s",
  async (step) => {
    saveStore({
      accounts: [
        createAccount(
          { ...user, onboardingCompleted: true, heroId: "OWL" },
          "",
          "",
        ),
      ],
      session: user.id,
    });
    open("/onboarding/" + step + "?redirect=%2Fgoals");
    await waitFor(() => expect(window.location.pathname).toBe("/goals"));
  },
);
it("после ошибки оставляет выбор и позволяет повторить сохранение", async () => {
  const actor = userEvent.setup();
  saveOnboardingDraft("hero", ["OWL"]);
  saveOnboardingDraft("spheres", ["health"]);
  vi.spyOn(heroService, "onboard").mockRejectedValueOnce(new Error("offline"));
  open("/onboarding/setup-spheres?redirect=%2Fgoals");
  await actor.click(await screen.findByRole("button", { name: "Готово" }));
  await waitFor(() => expect(heroService.onboard).toHaveBeenCalledTimes(1));
  await waitFor(() =>
    expect(screen.getByTestId("onboarding-spheres-next")).toBeEnabled(),
  );
  expect(readOnboardingDraft("hero")).toEqual(["OWL"]);
  await actor.click(screen.getByTestId("onboarding-spheres-next"));
  await waitFor(() => expect(window.location.pathname).toBe("/goals"));
});

it("переносит подтверждённые гостем шаблоны после ввода кода без повторного выбора", async () => {
  const actor = userEvent.setup();
  saveStore({ accounts: [] });
  open("/onboarding/select-hero?redirect=%2Fgoals");
  await actor.click(await screen.findByTestId("onboarding-hero-submit"));
  await actor.click(await screen.findByTestId("onboarding-sphere-chip-health"));
  await actor.click(await screen.findByTestId("onboarding-quest-toggle-walk"));
  await actor.click(screen.getByTestId("onboarding-spheres-next"));
  await actor.type(
    await screen.findByTestId("auth-name-input", {}, { timeout: 3000 }),
    "Ирина",
  );
  await actor.type(screen.getByTestId("auth-email-input"), user.email);
  await actor.type(screen.getByTestId("auth-password-input"), "TestOnly123!");
  await actor.click(screen.getByTestId("auth-consent-checkbox"));
  await actor.click(screen.getByTestId("auth-submit"));
  const code = await screen.findByTestId("auth-code-input");
  await actor.type(code, readStore().accounts[0]!.verificationCode);
  await actor.click(screen.getByTestId("auth-submit"));
  await waitFor(() => expect(window.location.pathname).toBe("/goals"));
  expect(readStore().accounts[0]?.tasks.map((t) => t.templateId)).toEqual([
    "walk",
  ]);
});
