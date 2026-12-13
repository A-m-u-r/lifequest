import { destinationLink } from "@/shared/lib/navigation";
import { Icon } from "@repo/ui/atoms/icon";
import { Link } from "react-router";
import css from "./AuthHeader.module.css";

/** Публичная шапка страниц входа/регистрации: лого и кнопка входа. */
export function AuthHeader({
  framed = false,
  mark,
  navigation,
  redirect = null,
}: {
  framed?: boolean;
  mark?: React.ReactNode;
  navigation?: React.ReactNode;
  redirect?: string | null;
}) {
  return (
    <header className={css.header} data-framed={framed}>
      <div className={css.shell}>
        <Link to={destinationLink("/welcome", redirect)} className={css.brand}>
          <span className={css.mark}>
            {mark ?? <Icon name="lq-cat" size={22} />}
          </span>
          LifeQuest
        </Link>
        {navigation}
        <Link
          to={destinationLink("/login", redirect)}
          className={css.login}
          data-testid="auth-login-link"
        >
          Войти
        </Link>
      </div>
    </header>
  );
}
