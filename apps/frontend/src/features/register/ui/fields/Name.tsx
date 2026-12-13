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
      rules={{ required: "Укажите имя героя" }}
      render={({ field }) => (
        <Input
          data-testid="auth-name-input"
          label="Имя героя (профиль)"
          required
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
