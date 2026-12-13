import { heroService } from "@/shared/api";
import { useApiMutation } from "@/shared/lib/mutations";

/** Меняет спутника в рамках существующего аккаунта. */
export function useSelectHero() {
  return useApiMutation(
    heroService.select,
    [["hero"], ["session"]],
    "Спутник выбран",
  );
}
