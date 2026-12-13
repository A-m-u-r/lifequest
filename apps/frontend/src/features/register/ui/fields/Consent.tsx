import { Controller, useFormContext } from "react-hook-form";
import { Text } from "@lifequest/ui/atoms/text";
import { Checkbox } from "@lifequest/ui/atoms/checkbox";
import { VStack } from "@lifequest/ui/layouts/v-stack";
import type { RegisterFormData } from "../../model/types";

export function Consent() {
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
          <Checkbox checked={field.value} onChange={field.onChange}>
            Согласие на обработку ПДн (152-ФЗ)
          </Checkbox>
          {errors.consent && (
            <Text.P2
              role="alert"
              style={{
                color: "var(--color-danger)",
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
