import { api, createRecord } from "../api-instance";
import type { Claim, Exchange, Reward, RewardInput } from "../contracts";

/** Магазин личных наград и обмены. */
export const rewardsService = {
  list: async () => (await api.get<Reward[]>("/rewards")).data,
  create: (payload: RewardInput) => createRecord("/rewards", payload),
  history: async () => (await api.get<Exchange[]>("/rewards/exchanges")).data,
  claim: async (id: string, exchangeId: string) =>
    (
      await api.post<Claim>(`/rewards/${encodeURIComponent(id)}/claim`, {
        exchangeId,
      })
    ).data,
};
