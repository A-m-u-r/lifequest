import { RhythmSettings } from "@/features/streak-actions";
import { Link, useLocation } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Block } from "@repo/ui/atoms/block";
import { Button } from "@repo/ui/atoms/button";
import { Chip } from "@repo/ui/atoms/chip";
import { heroQuery } from "@/entities/hero";
import { portraits } from "@/entities/mascot";
import { destinationLink, returnLink } from "@/shared/lib/navigation";
import { SubscriptionSettings } from "./SubscriptionSettings";
import css from "./SettingsPage.module.css";
import { useLogout } from "@/features/logout";
import { useSession } from "@/entities/auth";
import {
  AccountSettings,
  ProfileName,
  NotificationsSettings,
} from "@/features/account-settings";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { SettingsSkeleton, QueryState } from "@/shared/ui/query-state";
import { IconLink, Panel, Screen, ScreenHeading } from "@/shared/ui/screen";

/** Публичные настройки и защищённые подразделы аккаунта. */
export default function SettingsPage() {
  const { pathname } = useLocation();
  const session = useSession();
  const logout = useLogout();
  if (pathname === "/settings/account")
    return (
      <Screen>
        <IconLink to="/settings" icon="arrow-left">
          Настройки
        </IconLink>
        <ScreenHeading title="Аккаунт" />
        <QueryState query={session} loading={<SettingsSkeleton />}>
          {(user) => user && <AccountSettings user={user} />}
        </QueryState>
      </Screen>
    );
  if (pathname === "/settings/notifications")
    return (
      <Screen>
        <IconLink to="/settings" icon="arrow-left">
          Настройки
        </IconLink>
        <ScreenHeading title="Напоминания" />
        <Panel>
          <NotificationsSettings />
        </Panel>
      </Screen>
    );
  if (pathname === "/settings/subscription")
    return (
      <QueryState query={session} loading={<SettingsSkeleton />}>
        {(user) =>
          user && <SubscriptionSettings pro={user.role === "USER_PRO"} />
        }
      </QueryState>
    );
  return (
    <div className={css.page}>
      <ScreenHeading title="Настройки" />
      <QueryState query={session} loading={<SettingsSkeleton />}>
        {(user) => {
          const pro = user?.role === "USER_PRO";
          const active = user?.onboardingCompleted;
          return (
            <>
              {user ? (
                <>
                  <Block padding="lg" className={css.card}>
                    <h2>Профиль и герой</h2>
                    <ProfileName name={user.name} />
                    {active && <ActiveHero />}
                  </Block>
                  <Block padding="lg" className={css.card}>
                    <h2>Аккаунт и тариф</h2>
                    <div className={css.row}>
                      <div>
                        <p>Электронная почта</p>
                        {user.email}
                      </div>
                      {active && (
                        <Link to="/settings/account">Управление аккаунтом</Link>
                      )}
                    </div>
                    <div className={css.row}>
                      <div>
                        <p>Пароль</p>••••••••
                      </div>
                      <Link
                        aria-label="Изменить пароль"
                        to={destinationLink("/forgot-password", "/settings", {
                          returnTo: "/settings",
                          email: user.email,
                        })}
                      >
                        Изменить
                      </Link>
                    </div>
                    <div className={css.row}>
                      <div>
                        <p>Тариф</p>
                        <Chip kind="status" tone="neutral">
                          {pro ? "PRO" : "FREE"}
                        </Chip>
                      </div>
                      {active && (
                        <Link to="/settings/subscription">
                          {pro ? "Подписка" : "О тарифе PRO"}
                        </Link>
                      )}
                    </div>
                    {active && (
                      <div className={css.row}>
                        <div>
                          <p>Сессия</p>
                          Завершите сеанс на этом устройстве
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          isPending={logout.isPending}
                          data-testid="settings-logout-button"
                          onClick={logout.logout}
                        >
                          Выйти из аккаунта
                        </Button>
                      </div>
                    )}
                  </Block>
                </>
              ) : (
                <Block className={css.card}>
                  <Link to={destinationLink("/login", "/settings")}>
                    Войти в аккаунт
                  </Link>
                </Block>
              )}
              {active && (
                <Block padding="lg" className={css.card}>
                  <h2>Нагрузка и отдых</h2>
                  <RhythmSettings />
                </Block>
              )}
              {active && (
                <Block padding="lg" className={css.card}>
                  <h2>Напоминания</h2>
                  <div className={css.schedule}>
                    <NotificationsSettings />
                  </div>
                </Block>
              )}
              {active && (
                <Block padding="lg" className={css.card}>
                  <div className={css.row}>
                    <div>
                      <p>Магазин наград</p>
                      Сохранённые награды и монеты
                    </div>
                    <Link to="/rewards" aria-label="Открыть магазин наград">
                      Открыть
                    </Link>
                  </div>
                </Block>
              )}
              <div className={css.links}>
                <Link to={returnLink("/terms", "/settings")}>
                  Условия использования
                </Link>
                <Link to={returnLink("/privacy", "/settings")}>
                  Конфиденциальность
                </Link>
              </div>
            </>
          );
        }}
      </QueryState>
    </div>
  );
}

function ActiveHero() {
  const hero = useQuery(heroQuery);
  return (
    <QueryState
      query={hero}
      loading={
        <div className={css.row}>
          <div>
            <Skeleton width={140} height={18} />
            <Skeleton width="100%" height={32} />
          </div>
          <Skeleton width="35%" height={22} />
        </div>
      }
    >
      {({ id, name, level }) => (
        <div className={css.row}>
          <div>
            <p>Активный спутник</p>
            <div className={css.hero}>
              <img src={portraits[id].src} alt="" />
              <span>
                {name} ({portraits[id].trait}) · Уровень {level}
              </span>
            </div>
          </div>
          <Link
            className={css.change}
            data-testid="hero-select-change"
            to={returnLink("/hero/select", "/settings")}
          >
            Сменить спутника
          </Link>
        </div>
      )}
    </QueryState>
  );
}
