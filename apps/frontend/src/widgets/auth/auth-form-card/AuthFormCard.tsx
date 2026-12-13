import type { ReactNode } from "react";
import css from "./AuthFormCard.module.css";

interface AuthFormCardProps {
  children: ReactNode;
}

/** Белая карточка с формой и переключателем режима. */
export function AuthFormCard({ children }: AuthFormCardProps) {
  return <section className={css.card}>{children}</section>;
}
