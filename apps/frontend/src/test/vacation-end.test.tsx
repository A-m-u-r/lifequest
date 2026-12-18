import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { RhythmSettings } from "@/features/streak-actions";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
import { localDate, shiftDate } from "@/shared/lib/calendar";
import { renderWithProviders } from "./utils";

it("позволяет завершить каникулы, сохранив предыдущие дни паузы", async () => {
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
  const today = localDate();
  account.vacationFrom = shiftDate(today, -2);
  account.vacationUntil = shiftDate(today, 5);
  saveStore({ accounts: [account], session: account.user.id });
  renderWithProviders(<RhythmSettings />);
  await userEvent.click(
    await screen.findByRole("button", { name: /Завершить каникулы/ }),
  );
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Режим каникул" })).toBeVisible(),
  );
  const saved = readStore().accounts[0]!;
  expect(saved.vacationUntil).toBeUndefined();
  expect(saved.vacations).toEqual([
    { from: shiftDate(today, -2), until: shiftDate(today, -1) },
  ]);
});
