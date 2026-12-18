import { Suspense } from "react";
import { HeroStage } from "@/entities/hero";
import { TabSkeleton } from "./TabSkeleton";
import { Link, Outlet, useLocation, useMatch } from "react-router";
import { Icon } from "@repo/ui/atoms/icon";
import { BottomNav } from "@/widgets/bottom-nav";
import { CoinsBalance } from "@/widgets/coins-balance";
import css from "./AppLayout.module.css";

/** Верхняя панель, содержимое маршрута и постоянная нижняя навигация. */
export function AppLayout() {
  const today = Boolean(useMatch("/today"));
  const { pathname, search } = useLocation();
  const focus = today && search === "?focus=1";
  const tab = !focus && ["/today", "/goals", "/hero"].includes(pathname);
  return (
    <div className={css.shell} data-today={today}>
      <a href="#main-content" className={css.skip}>
        Перейти к содержимому
      </a>
      <header className={css.top} data-testid="app-topbar">
        <Link to="/today" className={css.brand}>
          LifeQuest <Icon name="lq-sparkle" size={18} />
        </Link>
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
        {tab ? (
          <HeroStage>
            <Suspense key={pathname} fallback={<TabSkeleton path={pathname} />}>
              <Outlet />
            </Suspense>
          </HeroStage>
        ) : (
          <Outlet />
        )}
      </main>
      {!focus && (
        <footer className={css.footer}>
          <BottomNav />
        </footer>
      )}
    </div>
  );
}
