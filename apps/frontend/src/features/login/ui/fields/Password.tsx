import { Controller, useFormContext } from "react-hook-form";
import { Link } from "react-router";
import { Input } from "@lifequest/ui/atoms/input";
import { Flex } from "@lifequest/ui/layouts/flex";
import { Text } from "@lifequest/ui/atoms/text";
import type { LoginPayload } from "../../model/useLogin";

export function Password() {
  const {
    control,
    formState: { errors },
  } = useFormContext<LoginPayload>();

  return (
    <>
      <Flex justify="between" max>
        <Text.P1Bold>Пароль</Text.P1Bold>
        <Link to="/forgot-password">
          <Text.P2>Забыли пароль?</Text.P2>
        </Link>
      </Flex>
      <Controller
        name="password"
        control={control}
        rules={{ required: "Пароль обязателен" }}
        render={({ field }) => (
          <Input
            aria-label="Пароль"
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
    </>
  );
}
