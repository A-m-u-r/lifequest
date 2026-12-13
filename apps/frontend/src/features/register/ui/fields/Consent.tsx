import { returnLink } from "@/shared/lib/navigation";
import { Link, useSearchParams } from "react-router";
import { Controller, useFormContext } from "react-hook-form";
import { Text } from "@repo/ui/atoms/text";
import { Checkbox } from "@repo/ui/atoms/checkbox";
import { VStack } from "@repo/ui/layouts/v-stack";
import type { RegisterFormData } from "../../model/types";

export function Consent() {
  const [params] = useSearchParams();
  const redirect = params.get("redirect");
  const {
    control,
    formState: { errors },
  } = useFormContext<RegisterFormData>();

  return (
    <Controller
      name="consent"
      control={control}
      rules={{ validate: (value) => value || "Необходимо согласие" }}
      render={({ field }) => (
        <VStack gap="1" max>
          <Checkbox
            data-testid="auth-consent-checkbox"
            checked={field.value}
            onChange={field.onChange}
          >
            Согласие на обработку
          </Checkbox>
          <p>
            <Link
              to={returnLink("/terms", "/register", redirect)}
              target="_blank"
              rel="noopener"
            >
              Условия
            </Link>{" "}
            ·{" "}
            <Link
              to={returnLink("/privacy", "/register", redirect)}
              target="_blank"
              rel="noopener"
            >
              Конфиденциальность
            </Link>
          </p>
          {errors.consent && (
            <Text.P2
              role="alert"
              style={{
                color: "var(--color-error-text)",
                fontSize: "var(--text-xs)",
              }}
            >
              {errors.consent.message}
            </Text.P2>
          )}
        </VStack>
      )}
    />
  );
}
