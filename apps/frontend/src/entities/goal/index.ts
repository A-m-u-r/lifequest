import { queryOptions } from "@tanstack/react-query";
import { goalsService } from "@/shared/api";
export type { Goal, GoalInput, GoalStep } from "@/shared/api";

export const goalsQuery = queryOptions({
  queryKey: ["goals"],
  queryFn: goalsService.list,
});
export const goalQuery = (id: string) =>
  queryOptions({
    queryKey: ["goals", id],
    queryFn: () => goalsService.get(id),
  });
