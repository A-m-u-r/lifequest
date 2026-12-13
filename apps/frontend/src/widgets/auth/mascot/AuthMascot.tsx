import { NoirPortrait } from "@/entities/mascot";
import css from "./AuthMascot.module.css";

interface AuthMascotProps {
  /** Варианты подписей вокруг нуара; без них показываем только портрет. */
  variant?: "coins" | "none";
}

/** Статичный нуар со статичными плашками наград (без анимаций). */
export function AuthMascot({ variant = "coins" }: AuthMascotProps) {
  return (
    <div className={css.mascot} data-variant={variant} aria-hidden="true">
      <div className={css.frame}>
        <NoirPortrait />
      </div>
      {variant === "coins" && (
        <div className={css.chips}>
          <span className={`${css.chip} ${css.chipCoins}`}>
            <svg
              viewBox="0 0 24 24"
              className={css.chipIcon}
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" fill="#ffb443" />
              <circle cx="12" cy="12" r="7" fill="#ffcf70" />
              <path
                d="M12 6.5l1.7 3.4 3.7.5-2.7 2.6.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.7-2.6 3.7-.5z"
                fill="#e58f1f"
              />
            </svg>
            +180 монет
          </span>
          <span className={`${css.chip} ${css.chipLevel}`}>
            <svg
              viewBox="0 0 24 24"
              className={css.chipIcon}
              aria-hidden="true"
            >
              <path
                d="M12 20C6 16.5 3 12.5 5 9.2c1.3-2.2 4.8-2.6 7 .8 2.2-3.4 5.7-3 7-.8 2 3.3-1 7.3-7 10.8z"
                fill="#f26d8d"
              />
            </svg>
            LVL 1
          </span>
          <span className={`${css.chip} ${css.chipXp}`}>
            <svg
              viewBox="0 0 24 24"
              className={css.chipIcon}
              aria-hidden="true"
            >
              <path
                d="M13 2L5 14h5l-2 8 9-13h-6z"
                fill="#1cb999"
                stroke="#098d81"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
            +50 XP
          </span>
        </div>
      )}
    </div>
  );
}
