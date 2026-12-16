import { api } from "../api-instance";
import type {
  AiGoalPlan,
  AiSphere,
  AiTaskEstimate,
  TaskKind,
} from "../contracts";

export const aiService = {
  planGoal: async (
    input: {
      title: string;
      deadline?: string;
      sphereId?: AiSphere;
      existingSteps?: string[];
      existingHabits?: string[];
    },
    signal?: AbortSignal,
  ) => (await api.post<AiGoalPlan>("/ai/goal-plan", input, { signal })).data,
  estimateTask: async (
    input: { title: string; kind: TaskKind; goalTitle?: string },
    signal?: AbortSignal,
  ) =>
    (await api.post<AiTaskEstimate>("/ai/task-estimate", input, { signal }))
      .data,
};
