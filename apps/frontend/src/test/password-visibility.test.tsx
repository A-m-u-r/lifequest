import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { LoginForm } from "@/features/login/ui/LoginForm";
import { RegisterForm } from "@/features/register/ui/RegisterForm";
import { renderWithProviders } from "./utils";

describe("Показать/скрыть пароль", () => {
  const forms = [
    ["вход", () => <LoginForm />],
    ["регистрация", () => <RegisterForm />],
  ] as const;

  it.each(forms)("%s: переключает тип поля пароля", async (_name, Form) => {
    const user = userEvent.setup();
    renderWithProviders(<Form />);

    const input = screen.getByTestId("auth-password-input");
    expect(input).toHaveAttribute("type", "password");

    const toggle = screen.getByTestId("auth-password-reveal");
    expect(toggle).toHaveAttribute("aria-label", "Показать пароль");
    await user.click(toggle);
    expect(input).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: "Скрыть пароль" }));
    expect(input).toHaveAttribute("type", "password");
  });
});
