import { emailPattern } from "@/shared/lib/email";
import { Controller, useFormContext } from "react-hook-form";
import { Input } from "@repo/ui/atoms/input";
import type { RegisterPayload } from "../../model/useRegister";

export function Email() {
  const {
    control,
    formState: { errors },
  } = useFormContext<RegisterPayload>();

  return (
    <Controller
      name="email"
      control={control}
      rules={{
        required: "Электронная почта обязательна",
        pattern: {
          value: emailPattern,
          message: "Некорректная электронная почта",
        },
      }}
      render={({ field }) => (
        <Input
          data-testid="auth-email-input"
          label="Электронная почта"
          required
          type="email"
          placeholder="example@mail.com"
          fullWidth
          state={errors.email ? "error" : "default"}
          errorMessage={errors.email?.message}
          {...field}
        />
      )}
    />
  );
}
