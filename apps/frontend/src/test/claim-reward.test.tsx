import { takeReaction } from "@/entities/hero";
import { act, waitFor } from "@testing-library/react";
import { useQuery } from "@tanstack/react-query";
import { beforeEach, describe, expect, it } from "vitest";
import { walletQuery } from "@/entities/wallet";
import { useClaimReward } from "@/features/claim-reward/model/useClaimReward";
import type { Reward, User, Wallet } from "@/shared/api";
import {
  createAccount,
  readStore,
  saveStore,
} from "@/shared/api/__mocks__/store";
import { localDate } from "@/shared/lib/calendar";
import { renderHookWithProviders } from "./utils";

const user: User = {
  id: "account",
  email: "demo@example.test",
  name: "Демо",
  role: "USER_FREE",
  heroId: "NOIR",
  onboardingCompleted: true,
};

const reward: Reward = {
  id: "movie",
  title: "Вечер кино",
  icon: "🎬",
  cost: 100,
  pinned: true,
  affordable: true,
};

beforeEach(() => {
  const account = createAccount(user, "unused", "");
  // Заработано ровно 100 монет — хватает на награду.
  account.rewards.push({ ...reward });
  account.ledger.prior = { xp: 0, coins: 100, date: localDate() };
  saveStore({ accounts: [account], session: user.id });
});

function setup() {
  return renderHookWithProviders(() => {
    const claim = useClaimReward();
    const wallet = useQuery(walletQuery);
    return { claim, wallet };
  });
}

describe("useClaimReward", () => {
  it("списывает монеты и сохраняет купон обмена", async () => {
    const { result, client } = setup();
    await waitFor(() =>
      expect(
        client.getQueryData(walletQuery.queryKey) as Wallet | undefined,
      ).toMatchObject({ coins: 100 }),
    );

    act(() => result.current.claim.mutate({ reward, exchangeId: "order-1" }));

    await waitFor(() => expect(result.current.claim.isSuccess).toBe(true));
    expect(client.getQueryData(walletQuery.queryKey)).toMatchObject({
      coins: 0,
    });
    const exchanges = readStore().accounts[0]?.exchanges;
    expect(exchanges?.[0]).toMatchObject({ id: "order-1", cost: 100 });
    expect(takeReaction(client)).toBe("BuySuccess");
  });

  it("отказывается при нехватке монет и не трогает кошелёк", async () => {
    const account = readStore();
    account.accounts[0]!.rewards[0]!.cost = 500;
    saveStore(account);

    const { result } = setup();
    act(() =>
      result.current.claim.mutate({
        reward: { ...reward, cost: 500 },
        exchangeId: "order-2",
      }),
    );

    await waitFor(() => expect(result.current.claim.isError).toBe(true));
    const wallet = readStore().accounts[0];
    expect(
      Object.values(wallet!.ledger).reduce(
        (sum, entry) => sum + entry.coins,
        0,
      ),
    ).toBe(100);
    expect(wallet!.exchanges).toEqual([]);
  });
});
