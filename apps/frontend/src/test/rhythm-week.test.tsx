import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect } from "vitest";
import { RhythmSettings, StreakActions } from "@/features/streak-actions";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
import { localDate, shiftDate } from "@/shared/lib/calendar";
import { renderWithProviders } from "./utils";
function setup(done = false, previous = false, view = <StreakActions />) {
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
  if (previous)
    account.ledger.previous = {
      date: shiftDate(localDate(), -2),
      coins: 10,
      xp: 20,
    };
  if (done)
    account.ledger.test = {
      date: shiftDate(localDate(), -1),
      coins: 10,
      xp: 20,
    };
  saveStore({ session: "a", accounts: [account] });
  render(<div id="portals" />);
  renderWithProviders(view);
  return userEvent.setup();
}
it("выделяет сегодня независимо от выполнения и скрывает настройки нагрузки и отдыха", async () => {
  setup();
  expect(await screen.findByLabelText(/сегодня · без отметки/)).toHaveAttribute(
    "aria-current",
    "date",
  );
  expect(screen.queryByTestId("goals-freeze-button")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: /Режим каникул|Снизить нагрузку/ }),
  ).not.toBeInTheDocument();
});
it("включает каникулы из настроек", async () => {
  const user = setup(false, false, <RhythmSettings />);
  await user.click(
    await screen.findByRole("button", { name: "Режим каникул" }),
  );
  const submit = await screen.findByRole("button", {
    name: "Включить каникулы",
  });
  await waitFor(() => expect(submit).toBeEnabled());
  await user.click(submit);
  expect(
    await screen.findByRole("button", { name: "Завершить каникулы" }),
  ).toBeVisible();
});
it("позволяет снизить и вернуть нагрузку в настройках", async () => {
  const user = setup(false, false, <RhythmSettings />);
  await user.click(
    await screen.findByRole("button", { name: "Снизить нагрузку" }),
  );
  const restore = await screen.findByRole("button", {
    name: "Вернуть обычную нагрузку",
  });
  expect(readStore().accounts[0].reducedLoad).toBe(true);
  await waitFor(() => expect(restore).toBeEnabled());
  await user.click(restore);
  await waitFor(() => expect(readStore().accounts[0].reducedLoad).toBe(false));
});
it("защищает только вчерашний пропуск и показывает результат", async () => {
  const user = setup(false, true);
  await user.click(await screen.findByTestId("goals-freeze-button"));
  await user.click(await screen.findByTestId("action-dialog-confirm"));
  await waitFor(() =>
    expect(screen.queryByTestId("goals-freeze-button")).not.toBeInTheDocument(),
  );
  expect(readStore().accounts[0].frozen).toEqual([shiftDate(localDate(), -1)]);
});
it("не предлагает тратить заморозку за выполненный день", async () => {
  setup(true);
  await screen.findByTestId("streak-length");
  expect(screen.queryByTestId("goals-freeze-button")).not.toBeInTheDocument();
  expect(screen.getByTestId("streak-length")).toHaveTextContent(
    "1 день подряд",
  );
});
