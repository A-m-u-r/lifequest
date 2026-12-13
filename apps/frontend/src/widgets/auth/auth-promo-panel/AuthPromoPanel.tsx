import type { ReactNode } from "react";
import { VStack } from "@repo/ui/layouts/v-stack";
import { Text } from "@repo/ui/atoms/text";
import css from "./AuthPromoPanel.module.css";

interface AuthPromoPanelProps {
  /** Текст бейджа, заголовка и подзаголовка под режим. */
  mode: "login" | "register";
  /** Маскот под текстом (обычно AuthMascot). */
  children: ReactNode;
}

const COPY = {
  login: {
    badge: null,
    title: "Войти в LifeQuest",
    subtitle: "Твои крутые награды уже ждут в накопителе монет",
  },
  register: {
    badge: null,
    title: "Создать аккаунт",
    subtitle: "Выбери спутника и пройди путь к большому XP и наградам",
  },
} as const;

/** Левая промо-панель: бейдж, заголовок, подзаголовок и нуар. */
export function AuthPromoPanel({ mode, children }: AuthPromoPanelProps) {
  const { badge, title, subtitle } = COPY[mode];

  return (
    <VStack gap="4" align="center" className={css.panel}>
      <VStack gap="2" align="start" className={css.copy}>
        {badge ? <span className={css.badge}>{badge}</span> : null}
        <Text.H1>{title}</Text.H1>
        <Text.P2 className={css.subtitle}>{subtitle}</Text.P2>
      </VStack>
      {children}
    </VStack>
  );
}
