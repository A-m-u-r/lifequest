import { api } from "../api-instance";
import type { Wallet } from "../contracts";

/** Текущий баланс аккаунта. */
export const walletService = {
  get: async () => (await api.get<Wallet>("/wallet")).data,
};
