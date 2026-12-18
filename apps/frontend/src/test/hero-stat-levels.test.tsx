import userEvent from "@testing-library/user-event";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import HeroPage from "@/pages/hero/hero-page/HeroPage";
import { createAccount, saveStore } from "@/shared/api/__mocks__/store";
import { localDate } from "@/shared/lib/calendar";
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
  for (const [sphereId, xp] of [
    ["health", 140],
    ["study", 100],
    ["work", 99],
    ["finance", 200],
  ] as const) {
    account.ledger[`test:${sphereId}`] = {
      date: localDate(),
      xp,
      coins: 0,
      sphereId,
    };
  }
  saveStore({ accounts: [account], session: account.user.id });
});

it("показывает уровень сферы и остаток опыта до следующего уровня", async () => {
  renderWithProviders(<HeroPage />);
  const health = await screen.findByTestId("hero-stat-Здоровье");
  expect(within(health).getByText("2 уровень")).toBeVisible();
  expect(within(health).getByText("40 / 100 XP до уровня 3")).toBeVisible();
  expect(within(health).getByText("Всего 140 XP")).toBeVisible();
  expect(within(health).getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "40",
  );
  const study = screen.getByTestId("hero-stat-Интеллект");
  expect(within(study).getByText("2 уровень")).toBeVisible();
  expect(within(study).getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "0",
  );
  const work = screen.getByTestId("hero-stat-Концентрация");
  expect(within(work).getByText("1 уровень")).toBeVisible();
  expect(within(work).getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "99",
  );
  const finance = screen.getByTestId("hero-stat-Финансы");
  expect(within(finance).getByText("3 уровень")).toBeVisible();
  expect(within(finance).getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "0",
  );
  expect(
    within(screen.getByTestId("hero-stat-Отдых")).getByText("1 уровень"),
  ).toBeVisible();
});

it("показывает пояснение характеристик только в подсказке", async () => {
  const actor = userEvent.setup();
  render(<div id="portals" />);
  renderWithProviders(<HeroPage />);
  const help = await screen.findByRole("button", {
    name: "Как растут характеристики",
  });
  expect(screen.queryByText("Сменить спутника")).not.toBeInTheDocument();
  expect(screen.queryByText(/Твой спутник растёт/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Выполняй дела и шаги/)).not.toBeInTheDocument();
  await actor.click(help);
  expect(screen.getByRole("tooltip")).toHaveTextContent(/каждые 100 XP/);
  expect(help).toHaveAccessibleDescription(/награды или сложность/);
  await actor.keyboard("{Escape}");
  expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
});

it("сохраняет размер кольца опыта при загрузке и показывает баннер без полоски", async () => {
  renderWithProviders(<HeroPage />);
  const loading = screen.getByTestId("hero-profile-loading");
  const loaded = await screen.findByTestId("hero-profile-card");
  for (const banner of [loading, loaded]) {
    expect(banner).not.toHaveAttribute("data-tone");
    expect(banner.querySelector('svg[role="progressbar"]')).toHaveAttribute(
      "viewBox",
      "0 0 124 124",
    );
  }
});
