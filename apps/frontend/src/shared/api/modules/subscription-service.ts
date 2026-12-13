import { api } from "../api-instance";
import type { Plan } from "../contracts";

/** Каталог тарифов. */
export const subscriptionService = {
  plans: async () => (await api.get<Plan[]>("/subscription/plans")).data,
};
