import type { ReactNode } from "react";
import css from "./AuthLayout.module.css";

interface AuthLayoutProps {
  /** Режим оформления: фон и акценты отличаются для входа и регистрации. */
  mode: "login" | "register";
  children: ReactNode;
}

/** Каркас страниц входа/регистрации: публичная шапка и градиентный фон. */
export function AuthLayout({ mode, children }: AuthLayoutProps) {
  return (
    <main className={css.page} data-mode={mode}>
      {children}
    </main>
  );
}
