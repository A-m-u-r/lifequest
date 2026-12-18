import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { LoginForm } from "@/features/login";
import { RegisterForm } from "@/features/register";
import { RewardForm } from "@/features/reward-editor/ui/RewardForm";
import { authService } from "@/shared/api";
import { renderWithProviders } from "./utils";

afterEach(() => {
  vi.restoreAllMocks();
});

it("не отправляет неполную форму и разрешает повтор после ошибки без потери ввода", async () => {
  const user = userEvent.setup();
  let reject!: (error: Error) => void;
  const first = new Promise<never>((_, fail) => {
    reject = fail;
  });
  const login = vi
    .spyOn(authService, "login")
    .mockReturnValueOnce(first)
    .mockRejectedValue(new Error());
  renderWithProviders(<LoginForm />);
  const form = screen.getByTestId("login-form");
  const email = screen.getByTestId("auth-email-input");
  const password = screen.getByTestId("auth-password-input");
  const button = screen.getByTestId("auth-submit");
  expect(button).toBeDisabled();
  fireEvent.submit(form);
  expect(login).not.toHaveBeenCalled();
  await user.type(email, "anna@example.test");
  await user.type(password, "1234567");
  expect(button).toBeDisabled();
  await user.type(password, "8");
  await waitFor(() => expect(button).toBeEnabled());
  await user.click(button);
  await waitFor(() => expect(login).toHaveBeenCalledTimes(1));
  expect(form).toHaveAttribute("aria-busy", "true");
  expect(button).toHaveAttribute("aria-busy", "true");
  expect(button).toBeDisabled();
  expect(email).toBeDisabled();
  expect(password).toBeDisabled();
  fireEvent.submit(form);
  await user.click(button);
  expect(login).toHaveBeenCalledTimes(1);
  reject(new Error());
  await waitFor(() => expect(button).toBeEnabled());
  expect(email).toHaveValue("anna@example.test");
  expect(password).toHaveValue("12345678");
  await user.click(button);
  await waitFor(() => expect(login).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(button).toBeEnabled());
});

it("проверяет имя, почту и согласие при каждом изменении", async () => {
  const user = userEvent.setup();
  renderWithProviders(<RegisterForm />);
  const submit = screen.getByTestId("auth-submit");
  const name = screen.getByTestId("auth-name-input");
  const email = screen.getByTestId("auth-email-input");
  const consent = screen.getByTestId("auth-consent-checkbox");
  await user.type(name, "  А");
  await user.type(email, "anna@");
  await user.type(screen.getByTestId("auth-password-input"), "12345678");
  await user.click(consent);
  expect(submit).toBeDisabled();
  await user.type(email, "example.test");
  expect(submit).toBeDisabled();
  await user.type(name, "ня");
  await waitFor(() => expect(submit).toBeEnabled());
  await user.click(consent);
  await waitFor(() => expect(submit).toBeDisabled());
  await user.click(consent);
  await waitFor(() => expect(submit).toBeEnabled());
  await user.clear(email);
  await waitFor(() => expect(submit).toBeDisabled());
});

it("отклоняет пустую, дробную и недопустимую цену, описание можно пропустить", async () => {
  const user = userEvent.setup();
  renderWithProviders(<RewardForm onSaved={vi.fn()} />);
  const submit = screen.getByTestId("reward-save-button");
  expect(submit).toBeDisabled();
  await user.type(screen.getByLabelText(/Название награды/), "Кофе");
  await waitFor(() => expect(submit).toBeEnabled());
  const cost = screen.getByRole("spinbutton");
  for (const value of ["", "0", "2.5", "100001"]) {
    fireEvent.change(cost, { target: { value } });
    await waitFor(() => expect(submit).toBeDisabled());
  }
  await user.clear(cost);
  await user.type(cost, "10");
  await waitFor(() => expect(submit).toBeEnabled());
});
