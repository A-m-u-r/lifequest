import { waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { RewardForm } from "@/features/reward-editor/ui/RewardForm";
import { rewardsService } from "@/shared/api";
import type { User } from "@/shared/api";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
import { renderWithProviders } from "./utils";

const user: User = {
  id: "account",
  email: "demo@example.test",
  name: "Демо",
  role: "USER_FREE",
  heroId: "NOIR",
  onboardingCompleted: true,
};

beforeEach(() => {
  const account = createAccount(user, "unused", "");
  saveStore({ accounts: [account], session: user.id });
});

describe("RewardForm (S08: название + цена)", () => {
  it("не сохраняет награду без названия и цены", async () => {
    const createSpy = vi.spyOn(rewardsService, "create");
    const onSaved = vi.fn();
    renderWithProviders(<RewardForm onSaved={onSaved} />);

    await userEvent.click(screen.getByRole("button", { name: "Сохранить" }));

    await waitFor(() => expect(createSpy).not.toHaveBeenCalled());
  });

  it("создаёт награду с валидным названием и ценой", async () => {
    const onSaved = vi.fn();
    renderWithProviders(<RewardForm onSaved={onSaved} />);

    await userEvent.type(
      screen.getByRole("textbox", { name: /Название/ }),
      "Настольная игра",
    );
    const cost = screen.getByRole("spinbutton");
    await userEvent.clear(cost);
    await userEvent.type(cost, "120");
    await userEvent.click(screen.getByRole("button", { name: "Сохранить" }));

    // Тост ждёт перед onSaved — даём анимациям отыграть под waitFor.
    await waitFor(() => expect(onSaved).toHaveBeenCalled(), {
      timeout: 3000,
    });
    const created = readStore().accounts[0]?.rewards.at(-1);
    expect(created?.title).toBe("Настольная игра");
    expect(created?.cost).toBe(120);
  });
});
