import { Link } from "react-router";
import { destinationLink } from "@/shared/lib/navigation";
import css from "./WelcomeHeader.module.css";

interface WelcomeHeaderProps {
  redirect?: string | null;
}

/** Публичная шапка лендинга: логотип и вход. */
export function WelcomeHeader({ redirect = null }: WelcomeHeaderProps) {
  return (
    <header className={css.header}>
      <div className={css.shell}>
        <Link to={destinationLink("/welcome", redirect)} className={css.brand}>
          LifeQuest
        </Link>
        <Link
          to={destinationLink("/login", redirect)}
          className={css.login}
          data-testid="welcome-login-link"
        >
          Войти
        </Link>
      </div>
    </header>
  );
}
