import { FormProvider, useForm } from "react-hook-form";
import { Button } from "@repo/ui/atoms/button";
import { VStack } from "@repo/ui/layouts/v-stack";
import { errorMessage } from "@/shared/lib/mutations";
import { useLogin, type LoginPayload } from "../model/useLogin";
import { Email, Password } from "./fields";

export function LoginForm() {
  const form = useForm<LoginPayload>({
    mode: "onBlur",
    defaultValues: { email: "", password: "" },
  });
  const { loginAsync } = useLogin();

  const onSubmit = async (values: LoginPayload) => {
    try {
      await loginAsync(values);
    } catch (error) {
      form.setError("root", { message: errorMessage(error) });
    }
  };

  return (
    <FormProvider {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        data-testid="login-form"
      >
        <VStack gap="4" max>
          <Email />
          <Password />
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
            Войти
          </Button>
        </VStack>
      </form>
    </FormProvider>
  );
}
