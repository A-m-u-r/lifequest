import { queryOptions } from "@tanstack/react-query";
import { streakService } from "@/shared/api";
export type { Streak } from "@/shared/api";

export const streakQuery = queryOptions({
  queryKey: ["streak"],
  queryFn: streakService.get,
});
