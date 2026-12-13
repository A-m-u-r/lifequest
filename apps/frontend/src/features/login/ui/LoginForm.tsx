import type { ReactNode } from "react";
import { FormProvider, useForm, useFormContext } from "react-hook-form";
import { Button } from "@lifequest/ui/atoms/button";
import { VStack } from "@lifequest/ui/layouts/v-stack";
import { useLogin, type LoginPayload } from "../model/useLogin";
import { Email, Password } from "./fields";

export interface LoginFormProps {
  children: ReactNode;
}

export function LoginForm({ children }: LoginFormProps) {
  const form = useForm<LoginPayload>({
    mode: "onBlur",
    defaultValues: { email: "", password: "" },
  });
  const { loginAsync } = useLogin();

  const onSubmit = async (values: LoginPayload) => {
    await loginAsync(values);
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <VStack gap="4" max>
          {children}
        </VStack>
      </form>
    </FormProvider>
  );
}

LoginForm.Fields = function Fields() {
  return (
    <VStack gap="4" max>
      <Email />
      <Password />
    </VStack>
  );
};

LoginForm.SubmitButton = function SubmitButton() {
  const {
    formState: { isSubmitting },
  } = useFormContext<LoginPayload>();

  return (
    <Button type="submit" isPending={isSubmitting} fullWidth>
      Войти
    </Button>
  );
};
