import { Controller, useFormContext } from "react-hook-form";
import { Input } from "@lifequest/ui/atoms/input";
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
      rules={{ required: "Пароль обязателен" }}
      render={({ field }) => (
        <Input
          label="Пароль"
          required
          type="password"
          showPasswordToggle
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
