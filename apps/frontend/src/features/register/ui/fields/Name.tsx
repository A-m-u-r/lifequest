import { Controller, useFormContext } from "react-hook-form";
import { Input } from "@repo/ui/atoms/input";
import type { RegisterPayload } from "../../model/useRegister";

export function Name() {
  const {
    control,
    formState: { errors },
  } = useFormContext<RegisterPayload>();

  return (
    <Controller
      name="name"
      control={control}
      rules={{
        validate: (value) =>
          value.trim().length >= 2 || "Введите минимум 2 символа.",
      }}
      render={({ field }) => (
        <Input
          data-testid="auth-name-input"
          label="Имя героя (профиль)"
          required
          maxLength={60}
          placeholder="Лена Прокачка"
          fullWidth
          state={errors.name ? "error" : "default"}
          errorMessage={errors.name?.message}
          {...field}
        />
      )}
    />
  );
}
