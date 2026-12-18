import { useQuery } from "@tanstack/react-query";
import { invitations, partyQuery } from "@/entities/party";
import { Suspense, useLayoutEffect } from "react";
import { PageSkeleton } from "./PageSkeleton";
import { FocusSkeleton } from "@/widgets/today-dashboard/FocusSkeleton";
import { TabSkeleton } from "./TabSkeleton";
import { Link, Outlet, useLocation, useMatch } from "react-router";
import { Icon } from "@repo/ui/atoms/icon";
import { BottomNav } from "@/widgets/bottom-nav";
import { CoinsBalance } from "@/widgets/coins-balance";
import css from "./AppLayout.module.css";

/** Верхняя панель, содержимое маршрута и постоянная нижняя навигация. */
export function AppLayout() {
  const today = Boolean(useMatch("/today"));
  const { pathname, search, hash } = useLocation();
  const focus = today && search === "?focus=1";
  useLayoutEffect(() => {
    // Длинный список не должен передавать прокрутку следующей вкладке.
    if (window.scrollY && !hash) window.scrollTo(0, 0);
  }, [pathname, focus, hash]);
  const pending = useQuery({
    ...partyQuery,
    enabled: !focus,
    select: invitations,
  }).data;
  const tab = !focus && ["/today", "/goals", "/hero"].includes(pathname);
  return (
    <div className={css.shell} data-today={today} data-focus={focus}>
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
        <Suspense
          key={focus ? "focus" : pathname}
          fallback={
            tab ? (
              <TabSkeleton path={pathname} />
            ) : focus ? (
              <FocusSkeleton />
            ) : (
              <PageSkeleton path={pathname} />
            )
          }
        >
          <Outlet />
        </Suspense>
      </main>
      {!focus && (
        <footer className={css.footer}>
          <BottomNav
            invitations={pending?.count}
            challengesOnly={Boolean(
              pending?.challenges.length && !pending.friends.length,
            )}
          />
        </footer>
      )}
    </div>
  );
}
