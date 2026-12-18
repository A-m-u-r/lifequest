import { AsyncForm, SubmitButton } from "@/shared/ui/async-form";
import { useLiveForm } from "@/shared/lib/use-live-form";
import { FormProvider } from "react-hook-form";

import { VStack } from "@repo/ui/layouts/v-stack";

import { useRegister } from "../model/useRegister";
import type { RegisterFormData } from "../model/types";
import { Name, Email, Password, Consent } from "./fields";

export function RegisterForm() {
  const form = useLiveForm<RegisterFormData>({
    defaultValues: { name: "", email: "", password: "", consent: false },
  });
  const { registerAsync } = useRegister();

  return (
    <FormProvider {...form}>
      <AsyncForm
        ready={form.formState.isValid}
        pending={form.formState.isSubmitting}
        onSubmit={form.submit((values) =>
          registerAsync({ ...values, name: values.name.trim() }),
        )}
        noValidate
        data-testid="register-form"
      >
        <VStack gap="4" max>
          <Name />
          <Email />
          <Password />
          <Consent />
          {form.submitError && <p role="alert">{form.submitError}</p>}
          <SubmitButton size="lg" fullWidth data-testid="auth-submit">
            Создать аккаунт
          </SubmitButton>
        </VStack>
      </AsyncForm>
    </FormProvider>
  );
}
