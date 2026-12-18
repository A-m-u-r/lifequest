import { clearOnboardingDraft } from "@/features/onboarding-draft";
import { useNavigate, useSearchParams } from "react-router";
import { useRefreshSession } from "@/entities/auth";
import { authService } from "@/shared/api";
import type { Credentials } from "@/shared/api";
import { useApiMutation } from "@/shared/lib/mutations";
import { safeDestination } from "@/shared/lib/navigation";

export type LoginPayload = Credentials;

/** Вход по почте с восстановлением запрошенного маршрута. */
export function useLogin() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const refresh = useRefreshSession();
  const mutation = useApiMutation(async (payload: LoginPayload) => {
    await authService.login(payload);
    if (!(await refresh())) throw new Error("Сессия недоступна.");
    clearOnboardingDraft();
    navigate(safeDestination(params.get("redirect")), { replace: true });
  });
  return { loginAsync: mutation.mutateAsync };
}
