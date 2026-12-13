import { destinationLink } from "@/shared/lib/navigation";
import { Link, useSearchParams } from "react-router";
import css from "./LoginContent.module.css";

/** Ссылки под формой входа: восстановление пароля и регистрация. */
export default function LoginContent() {
  const [params] = useSearchParams();
  const redirect = params.get("redirect");
  return (
    <div className={css.links}>
      <Link
        to={destinationLink("/forgot-password", redirect)}
        className={css.forgot}
      >
        Забыли пароль?
      </Link>
      <span className={css.cross}>
        Нет аккаунта?{" "}
        <Link
          to={destinationLink("/register", redirect)}
          className={css.crossLink}
        >
          Зарегистрироваться
        </Link>
      </span>
    </div>
  );
}
