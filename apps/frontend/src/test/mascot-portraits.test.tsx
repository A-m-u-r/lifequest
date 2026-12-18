import { screen, waitFor, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { portraits } from "@/entities/mascot";
import HeroPage from "@/pages/hero/hero-page/HeroPage";
import GoalsPage from "@/pages/goals/goals-page/GoalsPage";
import RewardsShopPage from "@/pages/rewards/rewards-shop-page/RewardsShopPage";
import { createAccount, saveStore } from "@/shared/api/__mocks__/store";
import { renderWithProviders } from "./utils";

it.each(["NOIR", "OWL", "ZEFIR"] as const)(
  "показывает выбранного спутника %s в кольце опыта, целях и наградах",
  async (heroId) => {
    const account = createAccount(
      {
        id: "player",
        email: "player@example.test",
        name: "Игрок",
        role: "USER_FREE",
        onboardingCompleted: true,
        heroId,
      },
      "",
      "",
    );
    saveStore({ accounts: [account], session: account.user.id });
    renderWithProviders(
      <>
        <HeroPage />
        <GoalsPage />
        <RewardsShopPage />
      </>,
    );
    const ring = await screen.findByTestId("hero-progress-ring");
    const src = portraits[heroId].src;
    expect(within(ring).getByRole("img")).toHaveAttribute("src", src);
    for (const section of ["goals-empty-state", "rewards-empty-state"]) {
      const empty = await screen.findByTestId(section);
      await waitFor(() =>
        expect(empty.querySelector("img")).toHaveAttribute("src", src),
      );
    }
  },
);
