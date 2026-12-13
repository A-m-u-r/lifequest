import { FormProvider, useForm } from "react-hook-form";
import { Button } from "@lifequest/ui/atoms/button";
import { VStack } from "@lifequest/ui/layouts/v-stack";
import { useRegister } from "../model/useRegister";
import type { RegisterFormData } from "../model/types";
import { Name, Email, Password, Consent } from "./fields";

export function RegisterForm() {
  const form = useForm<RegisterFormData>({
    mode: "onBlur",
    defaultValues: { name: "", email: "", password: "", consent: false },
  });
  const { registerAsync } = useRegister();
  const onSubmit = async ({ name, email, password }: RegisterFormData) => {
    await registerAsync({ name, email, password });
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <VStack gap="4" max>
          <Name />
          <Email />
          <Password />
          <Consent />
          <Button
            type="submit"
            isPending={form.formState.isSubmitting}
            fullWidth
          >
            Создать аккаунт
          </Button>
        </VStack>
      </form>
    </FormProvider>
  );
}
