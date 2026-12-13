import { rewardsService } from "@/shared/api";
import { useApiMutation } from "@/shared/lib/mutations";

/** Создаёт личную награду и обновляет закреплённую награду дня. */
export function useCreateReward() {
  return useApiMutation(
    rewardsService.create,
    [["rewards"], ["wallet"], ["tasks", "today"]],
    "Награда добавлена",
  );
}
