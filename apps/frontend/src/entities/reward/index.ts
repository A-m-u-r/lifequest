import { queryOptions } from "@tanstack/react-query";
import { rewardsService } from "@/shared/api";
export type { Reward, RewardInput } from "@/shared/api";

export const rewardsQuery = queryOptions({
  queryKey: ["rewards"],
  queryFn: rewardsService.list,
});
export { useCreateReward } from "./model/useCreateReward";
