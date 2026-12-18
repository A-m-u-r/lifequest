import { clearOnboardingDraft } from "@/features/onboarding-draft";
import { useNavigate } from "react-router";
import { useRefreshSession } from "@/entities/auth";
import { authService } from "@/shared/api";
import { useApiMutation } from "@/shared/lib/mutations";

/** Завершает сессию и очищает личные данные из кэша. */
export function useLogout() {
  const refresh = useRefreshSession();
  const navigate = useNavigate();
  const mutation = useApiMutation(async () => {
    await authService.logout();
    clearOnboardingDraft();
    await refresh();
    navigate("/welcome", { replace: true });
  });
  return { logout: () => mutation.mutate(), isPending: mutation.isPending };
}
