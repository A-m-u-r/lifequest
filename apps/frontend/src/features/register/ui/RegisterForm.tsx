import { FormProvider, useForm } from "react-hook-form";
import { Button } from "@repo/ui/atoms/button";
import { VStack } from "@repo/ui/layouts/v-stack";
import { errorMessage } from "@/shared/lib/mutations";
import { useRegister } from "../model/useRegister";
import type { RegisterFormData } from "../model/types";
import { Name, Email, Password, Consent } from "./fields";

export function RegisterForm() {
  const form = useForm<RegisterFormData>({
    mode: "onBlur",
    defaultValues: { name: "", email: "", password: "", consent: false },
  });
  const { registerAsync } = useRegister();
  const onSubmit = async (values: RegisterFormData) => {
    try {
      await registerAsync(values);
    } catch (error) {
      form.setError("root", { message: errorMessage(error) });
    }
  };

  return (
    <FormProvider {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        data-testid="register-form"
      >
        <VStack gap="4" max>
          <Name />
          <Email />
          <Password />
          <Consent />
          {form.formState.errors.root && (
            <p role="alert">{form.formState.errors.root.message}</p>
          )}
          <Button
            type="submit"
            size="lg"
            isPending={form.formState.isSubmitting}
            fullWidth
            data-testid="auth-submit"
          >
            Создать аккаунт
          </Button>
        </VStack>
      </form>
    </FormProvider>
  );
}
