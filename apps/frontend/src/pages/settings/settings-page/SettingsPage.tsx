import { Link, useLocation } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Block } from "@repo/ui/atoms/block";
import { Chip } from "@repo/ui/atoms/chip";
import { Icon } from "@repo/ui/atoms/icon";
import { heroQuery } from "@/entities/hero";
import { portraits } from "@/entities/mascot";
import { destinationLink } from "@/shared/lib/navigation";
import css from "./SettingsPage.module.css";
import { useSession } from "@/entities/auth";
import {
  AccountSettings,
  ProfileName,
  NotificationsSettings,
} from "@/features/account-settings";
import { QueryState } from "@/shared/ui/query-state";
import { IconLink, Panel, Screen, ScreenHeading } from "@/shared/ui/screen";

/** Публичные настройки и защищённые подразделы аккаунта. */
export default function SettingsPage() {
  const { pathname } = useLocation();
  const session = useSession();
  if (pathname === "/settings/account")
    return (
      <Screen>
        <IconLink to="/settings" icon="arrow-left">
          Настройки
        </IconLink>
        <ScreenHeading title="Аккаунт" />
        <QueryState query={session}>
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
      <Screen>
        <IconLink to="/settings" icon="arrow-left">
          Настройки
        </IconLink>
        <ScreenHeading title="Подписка" />
        <QueryState query={session}>
          {(user) => (
            <Panel>
              <p>
                Текущий тариф:{" "}
                <strong>{user?.role === "USER_PRO" ? "PRO" : "FREE"}</strong>
              </p>
              {user?.role === "USER_PRO" ? (
                <p>Управление подпиской появится позже.</p>
              ) : (
                <IconLink to="/pro" icon="sparkles">
                  Посмотреть PRO
                </IconLink>
              )}
            </Panel>
          )}
        </QueryState>
      </Screen>
    );
  return (
    <div className={css.page}>
      <ScreenHeading title="Настройки" />
      <QueryState query={session}>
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
                        to={destinationLink("/forgot-password", null, {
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
                          {pro ? "Подписка" : "Улучшить до PRO"}
                        </Link>
                      )}
                    </div>
                  </Block>
                </>
              ) : (
                <Block className={css.card}>
                  <Link to="/login">Войти в аккаунт</Link>
                </Block>
              )}
              <Block padding="lg" className={css.card}>
                <h2>Приложение</h2>
                <div className={css.row}>
                  <span>
                    Установка на главный экран появится в одной из следующих
                    версий.
                  </span>
                  <Chip kind="status" tone="neutral">
                    PWA
                  </Chip>
                </div>
                {active && (
                  <div className={css.schedule}>
                    <Link to="/settings/notifications">
                      Напоминания о квестах
                    </Link>
                    <NotificationsSettings />
                  </div>
                )}
              </Block>
              <div className={css.links}>
                <Link to={user ? "/today" : "/welcome"}>
                  <Icon name="arrow-left" size={16} />
                  На главную
                </Link>
                <Link to="/terms">Условия использования</Link>
                <Link to="/privacy">Конфиденциальность</Link>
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
    <QueryState query={hero}>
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
          <Link className={css.change} to="/hero/select">
            Сменить спутника
          </Link>
        </div>
      )}
    </QueryState>
  );
}
