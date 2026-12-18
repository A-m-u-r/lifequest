import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { it, expect } from "vitest";
import { AppRouter } from "@/app/app-router";
import {
  createAccount,
  saveStore,
  type StoredTask,
} from "@/shared/api/__mocks__/store";
import { localDate, shiftDate, weekday } from "@/shared/lib/calendar";
import { renderWithoutRouter } from "@/test/utils";

function openTask(data: Partial<StoredTask>) {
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
  account.tasks.push({
    id: "walk",
    kind: "quest",
    difficulty: "easy",
    title: "Прогулка",
    ...data,
  });
  saveStore({ session: "a", accounts: [account] });
  window.history.replaceState({}, "", "/tasks/walk?returnTo=%2Ftoday");
  render(<div id="portals" />);
  renderWithoutRouter(<AppRouter />);
  return screen.findByTestId("task-card-done-button", {}, { timeout: 4000 });
}
it("показывает награду, выполнение и отмену просроченного дела", async () => {
  const user = userEvent.setup();
  const action = await openTask({ date: shiftDate(localDate(), -1) });
  expect(screen.getByText("Просрочено")).toBeVisible();
  expect(screen.getByText("+20 XP")).toBeVisible();
  await user.click(action);
  expect(await screen.findByTestId("task-card-result")).toHaveTextContent(
    "Награда получена",
  );
  await waitFor(() => expect(action).toBeEnabled());
  await user.click(action);
  await waitFor(() =>
    expect(screen.queryByTestId("task-card-result")).toBeNull(),
  );
  expect(action).toHaveTextContent("Выполнить дело");
});
it("не разрешает отметить дело раньше даты", async () => {
  expect(await openTask({ date: shiftDate(localDate(), 1) })).toBeDisabled();
  expect(screen.getByText("Можно отметить завтра.")).toBeVisible();
});
it("показывает расписание и ближайший день привычки", async () => {
  const day = weekday(shiftDate(localDate(), 1));
  expect(await openTask({ kind: "habit", weekdays: [day] })).toBeDisabled();
  expect(screen.getByText("Можно отметить завтра.")).toBeVisible();
  expect(screen.getByLabelText(/по расписанию/)).toBeVisible();
});
