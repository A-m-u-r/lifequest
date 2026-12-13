import { goalsService } from "@/shared/api";
import type { StepInput } from "@/shared/api";
import { useApiMutation } from "@/shared/lib/mutations";

/** Создание цели и управление её шагами. */
export function useCreateGoal() {
  return useApiMutation(goalsService.create, [["goals"]], "Цель добавлена");
}

export function useAddStep(id: string) {
  return useApiMutation(
    (payload: StepInput) => goalsService.addStep(id, payload),
    [["goals"], ["hero"], ["wallet"], ["streak"], ["rewards"], ["tasks"]],
    "Шаг добавлен",
  );
}

export function useToggleStep() {
  return useApiMutation(
    ({ id, done }: { id: string; done: boolean }) =>
      goalsService.done(id, done),
    [["goals"], ["hero"], ["wallet"], ["streak"], ["rewards"], ["tasks"]],
  );
}
