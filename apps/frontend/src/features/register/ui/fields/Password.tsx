import { Controller, useFormContext } from "react-hook-form";
import { Input } from "@repo/ui/atoms/input";
import type { RegisterPayload } from "../../model/useRegister";

export function Password() {
  const {
    control,
    formState: { errors },
  } = useFormContext<RegisterPayload>();

  return (
    <Controller
      name="password"
      control={control}
      rules={{
        required: "Пароль обязателен",
        minLength: { value: 8, message: "Минимум 8 символов." },
      }}
      render={({ field }) => (
        <Input
          data-testid="auth-password-input"
          label="Пароль"
          required
          type="password"
          revealable
          revealTestId="auth-password-reveal"
          autoComplete="new-password"
          placeholder="••••••••"
          fullWidth
          state={errors.password ? "error" : "default"}
          errorMessage={errors.password?.message}
          {...field}
        />
      )}
    />
  );
}
