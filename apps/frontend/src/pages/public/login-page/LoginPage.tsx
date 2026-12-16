import { destinationLink, returnLink } from "@/shared/lib/navigation";
import { Link, useLocation, useNavigate } from "react-router";
import { Segment } from "@repo/ui/molecules/segment";
import { LoginForm } from "@/features/login";
import { LoginContent } from "@/widgets/auth/login-content";
import { RegisterContent } from "@/widgets/auth/register-content";
import { AuthLayout } from "@/widgets/auth/auth-layout";
import { AuthPromoPanel } from "@/widgets/auth/auth-promo-panel";
import { AuthFormCard } from "@/widgets/auth/auth-form-card";
import { AuthMascot } from "@/widgets/auth/mascot";
import owlPeek from "./owl-peek.png";
import css from "./LoginPage.module.css";

export default function LoginPage() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const redirect = new URLSearchParams(search).get("redirect");
  const mode = pathname === "/register" ? "register" : "login";

  return (
    <AuthLayout mode={mode}>
      <div className={css.layout}>
        <div className={css.promo}>
          <AuthPromoPanel mode={mode}>
            <AuthMascot />
          </AuthPromoPanel>
        </div>
        <div>
          <div className={css.owl}>
            <img src={owlPeek} alt="" />
          </div>
          <Segment
            aria-label="Вход или регистрация"
            selectedKey={mode}
            variant="ghost"
            size="lg"
            onSelectionChange={(key) =>
              navigate({
                pathname: key === "register" ? "/register" : "/login",
                search,
              })
            }
            className={css.modeSwitcher}
          >
            <Segment.Item id="login">Вход</Segment.Item>
            <Segment.Item id="register">Регистрация</Segment.Item>
          </Segment>
          <AuthFormCard>
            {mode === "login" ? (
              <>
                <LoginForm />
                <LoginContent />
              </>
            ) : (
              <RegisterContent />
            )}
            {mode === "login" ? (
              <p className={css.footnote}>
                При регистрации потребуется согласие на обработку персональных
                данных.{" "}
                <Link
                  to={returnLink("/privacy", "/login", redirect)}
                  target="_blank"
                  rel="noopener"
                >
                  Подробнее
                </Link>
              </p>
            ) : (
              <p className={css.footnote}>
                Уже есть аккаунт?{" "}
                <Link to={destinationLink("/login", redirect)}>Войти</Link>
              </p>
            )}
          </AuthFormCard>
        </div>
      </div>
    </AuthLayout>
  );
}
