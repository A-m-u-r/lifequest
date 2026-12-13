import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { Button } from "@repo/ui/atoms/button";
import { Input } from "@repo/ui/atoms/input";
import { useRefreshSession } from "@/entities/auth";
import { authService } from "@/shared/api";
import { isDemo } from "@/shared/api/api-instance";
import { errorMessage, useApiMutation } from "@/shared/lib/mutations";
import {
  destinationLink,
  returnDestination,
  safeDestination,
} from "@/shared/lib/navigation";
import { Companion, PublicShell, publicCss } from "@/widgets/auth/public-shell";
import css from "./AccountAccessPage.module.css";

type Fields = { email: string; code: string; password: string };

const screens = {
  verify: {
    title: "Подтверждение почты",
    description: "Введите код подтверждения из письма.",
    headline: "",
    intro: "",
    action: "Подтвердить",
  },
  forgot: {
    title: "Восстановление пароля",
    description:
      "Введите адрес электронной почты, указанный при регистрации, и мы отправим код для сброса пароля.",
    headline: "Забыли пароль?",
    intro: "Мы поможем вернуть вашего героя в игру",
    action: "Отправить код",
  },
  reset: {
    title: "Новый пароль",
    description: "Если для этой почты есть аккаунт, код придёт в письме.",
    headline: "Новый пароль",
    intro: "Создай новый пароль для своего приключения!",
    action: "Сохранить пароль",
  },
};

/** Подтверждение регистрации и восстановление доступа. */
export default function AccountAccessPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get("redirect");
  const verify = location.pathname === "/verify";
  const forgot = location.pathname === "/forgot-password";
  const fromSettings =
    !verify && returnDestination(params, "/login", "/settings") === "/settings";
  const scene = verify ? "verify" : forgot ? "forgot" : "reset";
  const screen = screens[scene];
  const [visible, setVisible] = useState(false);
  const form = useForm<Fields>({
    defaultValues: {
      email: params.get("email") ?? "",
      code: params.get("token") ?? "",
      password: "",
    },
  });
  const refresh = useRefreshSession();
  const save = useApiMutation(async (values: Fields) => {
    if (forgot) {
      const response = await authService.forgotPassword(values.email);
      navigate(
        destinationLink("/reset-password", redirect, {
          email: values.email,
          ...(fromSettings && { returnTo: "/settings" }),
        }),
        { state: { demoCode: response.data.demoCode } },
      );
    } else if (verify) {
      await authService.verify({ email: values.email, code: values.code });
      if (!(await refresh())) throw new Error("Сессия недоступна.");
      navigate(safeDestination(redirect), { replace: true });
    } else {
      await authService.resetPassword(values);
      await refresh();
      navigate(destinationLink("/login", redirect), { replace: true });
    }
  });
  const errors = form.formState.errors;
  const demoCode =
    isDemo && typeof location.state?.demoCode === "string"
      ? location.state.demoCode
      : undefined;
  return (
    <PublicShell>
      <div className={css.layout} data-scene={scene}>
        <div className={css.promo} aria-hidden="true">
          <div className={css.copy}>
            {screen.headline && (
              <>
                <p className={css.headline}>{screen.headline}</p>
                <p>{screen.intro}</p>
              </>
            )}
          </div>
          <Companion scene={scene} />
        </div>
        <section className={publicCss.card}>
          <h1>{screen.title}</h1>
          <p className={css.description}>{screen.description}</p>
          <div className={publicCss.mobilePanel}>
            {demoCode && (
              <p role="status" className={css.demo}>
                Демокод: <strong>{demoCode}</strong>
              </p>
            )}
            <form
              className={css.form}
              data-testid="account-access-form"
              noValidate
              onSubmit={form.handleSubmit(async (values) => {
                try {
                  await save.mutateAsync(values);
                } catch (error) {
                  form.setError("root", { message: errorMessage(error) });
                }
              })}
            >
              <Input
                data-testid="auth-email-input"
                label="Email"
                className={scene === "reset" ? undefined : css.email}
                placeholder="example@mail.com"
                required
                type="email"
                autoComplete="email"
                fullWidth
                state={errors.email ? "error" : "default"}
                errorMessage={errors.email?.message}
                {...form.register("email", {
                  required: "Введите email.",
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: "Проверьте email.",
                  },
                })}
              />
              {!forgot && (
                <Input
                  data-testid="auth-code-input"
                  label="Код из письма"
                  required
                  autoComplete="one-time-code"
                  fullWidth
                  state={errors.code ? "error" : "default"}
                  errorMessage={errors.code?.message}
                  {...form.register("code", { required: "Введите код." })}
                />
              )}
              {scene === "reset" && (
                <div className={css.password}>
                  <Input
                    data-testid="auth-password-input"
                    label="Новый пароль"
                    required
                    type={visible ? "text" : "password"}
                    autoComplete="new-password"
                    fullWidth
                    state={errors.password ? "error" : "default"}
                    errorMessage={errors.password?.message}
                    {...form.register("password", {
                      required: "Введите пароль.",
                      minLength: { value: 8, message: "Минимум 8 символов." },
                    })}
                  />
                  <button
                    className={css.toggle}
                    type="button"
                    aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
                    onClick={() => setVisible(!visible)}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      aria-hidden="true"
                    >
                      <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
                      <circle cx="12" cy="12" r="3" />
                      {visible && <path d="M3 3L21 21" />}
                    </svg>
                  </button>
                </div>
              )}
              {errors.root && (
                <p role="alert" className={css.error}>
                  {errors.root.message}
                </p>
              )}
              <Button
                type="submit"
                className={publicCss.primary}
                isPending={save.isPending}
                data-testid="auth-submit"
              >
                {screen.action}
              </Button>
            </form>
            <Link
              className={css.back}
              to={
                fromSettings ? "/settings" : destinationLink("/login", redirect)
              }
              replace
            >
              {fromSettings ? "Вернуться в настройки" : "Вернуться ко входу"}
            </Link>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
