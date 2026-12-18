import { isAxiosError } from "axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { rememberReaction } from "@/entities/hero";
import { walletQuery } from "@/entities/wallet";
import { rewardsService } from "@/shared/api";
import type { Reward } from "@/shared/api";
import { useToast } from "@/shared/lib/contexts/toasts-context";
import { errorMessage } from "@/shared/lib/mutations";

/** Оптимистично списывает монеты и подтверждает обмен одним ключом операции. */
export function useClaimReward() {
  const client = useQueryClient();
  const { getToast } = useToast();
  return useMutation({
    scope: { id: "reward-exchange" },
    mutationFn: ({
      reward,
      exchangeId,
    }: {
      reward: Reward;
      exchangeId: string;
    }) => rewardsService.claim(reward.id, exchangeId),
    onMutate: async ({ reward }) => {
      await client.cancelQueries({ queryKey: walletQuery.queryKey });
      const previous = client.getQueryData(walletQuery.queryKey);
      if (previous)
        client.setQueryData(walletQuery.queryKey, {
          coins:
            previous.coins >= reward.cost
              ? previous.coins - reward.cost
              : previous.coins,
        });
      return previous;
    },
    onError: (error, _variables, previous) => {
      if (previous) client.setQueryData(walletQuery.queryKey, previous);
      getToast({
        type: "error",
        message:
          isAxiosError(error) &&
          (!error.response || error.response.status >= 500)
            ? "Ответ не получен. Проверь обмен в магазине или открой «Мои купоны»."
            : errorMessage(error),
      });
    },
    onSuccess: (result) => {
      rememberReaction(client, "BuySuccess");
      client.setQueryData(walletQuery.queryKey, result.wallet);
      getToast({ type: "success", message: "Награда активирована" });
    },
    onSettled: async () => {
      await Promise.all(
        [["wallet"], ["rewards"], ["tasks", "today"]].map((queryKey) =>
          client.invalidateQueries({ queryKey }),
        ),
      );
    },
  });
}
