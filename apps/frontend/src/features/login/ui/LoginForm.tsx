import { AsyncForm, SubmitButton } from "@/shared/ui/async-form";
import { useLiveForm } from "@/shared/lib/use-live-form";
import { FormProvider } from "react-hook-form";

import { VStack } from "@repo/ui/layouts/v-stack";

import { useLogin, type LoginPayload } from "../model/useLogin";
import { Email, Password } from "./fields";

export function LoginForm() {
  const form = useLiveForm<LoginPayload>({
    defaultValues: { email: "", password: "" },
  });
  const { loginAsync } = useLogin();

  return (
    <FormProvider {...form}>
      <AsyncForm
        ready={form.formState.isValid}
        pending={form.formState.isSubmitting}
        onSubmit={form.submit((values) => loginAsync(values))}
        noValidate
        data-testid="login-form"
      >
        <VStack gap="4" max>
          <Email />
          <Password />
          {form.submitError && <p role="alert">{form.submitError}</p>}
          <SubmitButton size="lg" fullWidth data-testid="auth-submit">
            Войти
          </SubmitButton>
        </VStack>
      </AsyncForm>
    </FormProvider>
  );
}
