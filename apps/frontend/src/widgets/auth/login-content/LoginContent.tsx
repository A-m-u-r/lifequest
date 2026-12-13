import { Link } from "react-router";
import css from "./LoginContent.module.css";

/** Ссылки под формой входа: восстановление пароля и регистрация. */
export default function LoginContent() {
  return (
    <div className={css.links}>
      <Link to="/forgot-password" className={css.forgot}>
        Забыли пароль?
      </Link>
      <span className={css.cross}>
        Нет аккаунта?{" "}
        <Link to="/register" className={css.crossLink}>
          Зарегистрироваться
        </Link>
      </span>
    </div>
  );
}
