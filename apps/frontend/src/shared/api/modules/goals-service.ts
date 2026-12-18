import { api, createRecord } from "../api-instance";
import type { AiGoalPlan, Goal, GoalInput, StepInput } from "../contracts";

/** Долгосрочные цели и шаги. */
export const goalsService = {
  list: async () => (await api.get<Goal[]>("/goals")).data,
  get: async (id: string) =>
    (await api.get<Goal>(`/goals/${encodeURIComponent(id)}`)).data,
  create: async (payload: GoalInput) =>
    (await createRecord<Goal>("/goals", payload)).data,
  createWithPlan: async (payload: GoalInput & { plan: AiGoalPlan }) =>
    (await createRecord<Goal>("/goals/with-plan", payload)).data,
  addPlan: async (id: string, plan: AiGoalPlan) =>
    (await createRecord<Goal>(`/goals/${encodeURIComponent(id)}/plan`, plan))
      .data,
  edit: async (id: string, payload: GoalInput) =>
    (await api.patch<Goal>(`/goals/${encodeURIComponent(id)}`, payload)).data,
  remove: (id: string) => api.delete(`/goals/${encodeURIComponent(id)}`),
  addStep: (id: string, payload: StepInput) =>
    api.post(`/goals/${encodeURIComponent(id)}/steps`, payload),
  done: (id: string, done: boolean) =>
    api.patch(`/steps/${encodeURIComponent(id)}/done`, { done }),
};
