import { api } from "../api-instance";
import type { Hero, Onboarding, THeroId, User } from "../contracts";

/** Профиль, выбор героя и сохранение онбординга. */
export const heroService = {
  me: async () => (await api.get<Hero>("/hero/me")).data,
  select: (heroId: THeroId) => api.post("/hero/select", { heroId }),
  onboard: (payload: Onboarding) => api.post<User>("/onboarding", payload),
};
