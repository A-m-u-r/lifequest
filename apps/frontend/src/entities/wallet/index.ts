import { queryOptions } from "@tanstack/react-query";
import { walletService } from "@/shared/api";
export type { Wallet } from "@/shared/api";

export const walletQuery = queryOptions({
  queryKey: ["wallet"],
  queryFn: walletService.get,
});
