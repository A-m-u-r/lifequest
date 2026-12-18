import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AppRouter } from "@/app/app-router";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
import { localDate } from "@/shared/lib/calendar";
import { renderWithoutRouter } from "./utils";

function setup() {
  const account = createAccount(
    {
      id: "user",
      email: "test@example.test",
      name: "Анна",
      role: "USER_FREE",
      heroId: "NOIR",
      onboardingCompleted: true,
    },
    "",
    "",
  );
  const date = localDate();
  account.tasks.push(
    { id: "one", title: "Чтение", kind: "quest", date, difficulty: "easy" },
    { id: "two", title: "Прогулка", kind: "quest", date, difficulty: "medium" },
  );
  saveStore({ session: account.user.id, accounts: [account] });
  window.history.replaceState({}, "", "/today");
  render(<div id="portals" />);
  renderWithoutRouter(<AppRouter />);
  return userEvent.setup();
}
const ledger = () => readStore().accounts[0].ledger;

describe("Фокус-сессия", () => {
  it("начисляет награду только за выбранное дело после таймера и подтверждения", async () => {
    const actor = setup();
    await actor.click(
      await screen.findByTestId("today-start-quest", {}, { timeout: 4000 }),
    );
    await actor.selectOptions(screen.getByLabelText("Квест"), "two");
    await actor.click(screen.getByRole("button", { name: "5 мин" }));
    await actor.click(screen.getByRole("button", { name: "Запустить таймер" }));
    expect(await screen.findByRole("timer")).toHaveTextContent("05:00");
    const finish = screen.getByRole("button", { name: /Завершить квест/ });
    expect(finish).toBeDisabled();
    expect(ledger()).toEqual({});
    const start = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(start + 299000);
    fireEvent(document, new Event("visibilitychange"));
    expect(screen.getByRole("timer")).toHaveTextContent("00:01");
    expect(finish).toBeDisabled();
    clock.mockReturnValue(start + 300000);
    fireEvent(document, new Event("visibilitychange"));
    expect(screen.getByRole("timer")).toHaveTextContent("00:00");
    expect(ledger()).toEqual({});
    expect(finish).toBeEnabled();
    await actor.click(finish);
    clock.mockRestore();
    await waitFor(() => expect(window.location.search).toBe(""));
    expect(ledger()).toEqual({
      "task:two": expect.objectContaining({ xp: 40, coins: 20 }),
    });
  });
  it("не отмечает дело при отмене и отклоняет нулевую длительность", async () => {
    const actor = setup();
    await actor.click(await screen.findByTestId("today-start-quest"));
    const minutes = screen.getByLabelText("Длительность в минутах");
    fireEvent.change(minutes, { target: { value: "0" } });
    const start = screen.getByRole("button", { name: "Запустить таймер" });
    expect(start).toBeDisabled();
    fireEvent.change(minutes, { target: { value: "1" } });
    await actor.click(start);
    await actor.click(
      await screen.findByRole("button", { name: "Выйти без награды" }),
    );
    await screen.findByTestId("today-start-quest");
    expect(ledger()).toEqual({});
  });
});
