import { useQueryClient } from "@tanstack/react-query";
import { sessionQuery } from "@/entities/auth";
import { clearOnboardingDraft } from "@/features/onboarding-draft";
import { heroService } from "@/shared/api";
import type { Onboarding } from "@/shared/api";
import { useApiMutation } from "@/shared/lib/mutations";

/** Сохраняет спутника и сферы одной операцией; дела создаются из шаблонов сфер на сервере. */
export function useFinishOnboarding() {
  const client = useQueryClient();
  return useApiMutation(
    async (payload: Onboarding) => {
      const { data: user } = await heroService.onboard(payload);
      await client.cancelQueries({ queryKey: sessionQuery.queryKey });
      client.setQueryData(sessionQuery.queryKey, user);
      clearOnboardingDraft();
      return user;
    },
    [["hero"], ["tasks"], ["session"]],
  );
}