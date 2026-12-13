import { api } from "../api-instance";
import type { Goal, GoalInput, StepInput } from "../contracts";

/** Долгосрочные цели и шаги. */
export const goalsService = {
  list: async () => (await api.get<Goal[]>("/goals")).data,
  get: async (id: string) =>
    (await api.get<Goal>(`/goals/${encodeURIComponent(id)}`)).data,
  create: async (payload: GoalInput) =>
    (await api.post<Goal>("/goals", payload)).data,
  addStep: (id: string, payload: StepInput) =>
    api.post(`/goals/${encodeURIComponent(id)}/steps`, payload),
  done: (id: string, done: boolean) =>
    api.patch(`/steps/${encodeURIComponent(id)}/done`, { done }),
};
