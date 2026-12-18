import { rememberReaction } from "@/entities/hero";
import { goalsService } from "@/shared/api";
import type { AiGoalPlan, GoalInput, StepInput } from "@/shared/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/shared/lib/contexts/toasts-context";
import { errorMessage, useApiMutation } from "@/shared/lib/mutations";

/** Создание цели и управление её шагами. */
export function useCreateGoal() {
  return useApiMutation(goalsService.create, [["goals"]], "Цель добавлена");
}
export function useCreateGoalWithPlan() {
  return useApiMutation(
    goalsService.createWithPlan,
    [["goals"], ["tasks"]],
    "Цель и план добавлены",
  );
}
export function useAddGoalPlan(id: string) {
  return useApiMutation(
    (plan: AiGoalPlan) => goalsService.addPlan(id, plan),
    [["goals"], ["tasks"], ["hero"], ["wallet"], ["streak"], ["rewards"]],
    "План добавлен",
  );
}

export function useEditGoal() {
  return useApiMutation(
    ({ id, payload }: { id: string; payload: GoalInput }) =>
      goalsService.edit(id, payload),
    [["goals"], ["hero"]],
    "Цель обновлена",
  );
}

export function useDeleteGoal() {
  const client = useQueryClient();
  const { getToast } = useToast();
  return useMutation({
    mutationFn: goalsService.remove,
    onSuccess: async (_result, id) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["goals"], exact: true }),
        client.invalidateQueries({
          queryKey: ["goals", id],
          exact: true,
          refetchType: "none",
        }),
        client.invalidateQueries({ queryKey: ["tasks"] }),
      ]);
      getToast({ type: "success", message: "Цель удалена" });
    },
    onError: (error) =>
      getToast({ type: "error", message: errorMessage(error) }),
  });
}

export function useAddStep(id: string) {
  return useApiMutation(
    (payload: StepInput) => goalsService.addStep(id, payload),
    [["goals"], ["hero"], ["wallet"], ["streak"], ["rewards"], ["tasks"]],
    "Этап добавлен",
  );
}

export function useToggleStep() {
  const client = useQueryClient();
  return useApiMutation(
    async ({ id, done }: { id: string; done: boolean }) => {
      const result = await goalsService.done(id, done);
      rememberReaction(client, done ? "TaskSuccess" : null);
      return result;
    },
    [["goals"], ["hero"], ["wallet"], ["streak"], ["rewards"], ["tasks"]],
  );
}
