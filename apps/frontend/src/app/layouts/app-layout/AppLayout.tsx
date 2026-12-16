import { Link, Outlet, useLocation, useMatch } from "react-router";
import { Icon } from "@repo/ui/atoms/icon";
import { isDemo } from "@/shared/api/api-instance";
import { BottomNav } from "@/widgets/bottom-nav";
import { CoinsBalance } from "@/widgets/coins-balance";
import css from "./AppLayout.module.css";

/** Верхняя панель, содержимое маршрута и постоянная нижняя навигация. */
export function AppLayout() {
  const today = Boolean(useMatch("/today"));
  const { search } = useLocation();
  const focus = today && search === "?focus=1";
  return (
    <div className={css.shell} data-today={today}>
      <a href="#main-content" className={css.skip}>
        Перейти к содержимому
      </a>
      <header className={css.top} data-testid="app-topbar">
        <Link to="/today" className={css.brand}>
          LifeQuest <Icon name="lq-sparkle" size={18} />
        </Link>
        {isDemo && (
          <span className={css.demo} data-testid="app-demo-badge">
            Демо
          </span>
        )}
        <div className={css.actions}>
          <CoinsBalance golden />
          <Link
            className={css.settings}
            to="/settings"
            aria-label="Настройки"
            data-testid="settings-link"
          >
            <Icon name="settings" size={21} />
          </Link>
        </div>
      </header>
      <main id="main-content" className={css.content} tabIndex={-1}>
        <Outlet />
      </main>
      {!focus && (
        <footer className={css.footer}>
          <BottomNav />
        </footer>
      )}
    </div>
  );
}
