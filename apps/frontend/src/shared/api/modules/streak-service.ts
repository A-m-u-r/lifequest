import { api } from "../api-instance";
import type { Streak } from "../contracts";

/** Календарь ритма и способы бережного возврата. */
export const streakService = {
  get: async () => (await api.get<Streak>("/streak")).data,
  freeze: () => api.post("/streak/freeze"),
  vacation: (days: number) => api.post("/streak/vacation", { days }),
  endVacation: () => api.post("/streak/vacation/end"),
  restoreLoad: () => api.post("/streak/restore-load"),
  reduceLoad: () => api.post("/streak/reduce-load"),
  acknowledgeReturn: () => api.post("/streak/return"),
};
