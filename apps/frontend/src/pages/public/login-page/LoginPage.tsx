import { useLocation, useNavigate } from "react-router";
import { VStack } from "@lifequest/ui/layouts/v-stack";
import { Segment } from "@lifequest/ui/molecules/segment";
import { LoginContent } from "@/widgets/auth/login-content";
import { RegisterContent } from "@/widgets/auth/register-content";
import css from "./LoginPage.module.css";

export default function LoginPage() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const mode = pathname === "/register" ? "register" : "login";

  return (
    <main className={css.page}>
      <VStack className={css.shell}>
        <header className={css.navigation}>
          <Segment
            selectedKey={mode}
            onSelectionChange={(key) =>
              navigate({
                pathname: key === "register" ? "/register" : "/login",
                search,
              })
            }
            className={css.segment}
          >
            <Segment.Item id="login">Вход</Segment.Item>
            <Segment.Item id="register">Регистрация</Segment.Item>
          </Segment>
        </header>
        {mode === "login" && <LoginContent />}
        {mode === "register" && <RegisterContent />}
      </VStack>
    </main>
  );
}
