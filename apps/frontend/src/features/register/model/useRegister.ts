import { bindDraft } from "@/features/onboarding-draft";
import { useNavigate, useSearchParams } from "react-router";
import { authService } from "@/shared/api";
import type { Registration } from "@/shared/api";
import { useApiMutation } from "@/shared/lib/mutations";
import { destinationLink } from "@/shared/lib/navigation";

export type RegisterPayload = Omit<Registration, "consent">;

/** Регистрация с последующим подтверждением почты. */
export function useRegister() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const mutation = useApiMutation(async (payload: Registration) => {
    const response = await authService.register(payload);
    bindDraft(payload.email);
    navigate(
      destinationLink("/verify", params.get("redirect"), {
        email: payload.email,
      }),
      {
        state: { demoCode: response.data.demoCode },
      },
    );
  });
  return { registerAsync: mutation.mutateAsync };
}
