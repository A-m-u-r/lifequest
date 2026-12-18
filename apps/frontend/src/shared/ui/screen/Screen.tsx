import type { ReactNode } from "react";
import { Link } from "react-router";
import { Icon } from "@repo/ui/atoms/icon";
import { EmptyState } from "@repo/ui/molecules/empty-state";
import css from "./Screen.module.css";

/** Колонка основного содержимого экрана. */
export function Screen({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className ? css.stack + " " + className : css.stack}>
      {children}
    </div>
  );
}

export function CardArrow() {
  return <Icon name="chevron-left" size={18} className={css.cardArrow} />;
}

/** Заголовок экрана и основное действие. */
export function ScreenHeading({
  title,
  description,
  action,
  underline = false,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  /** Рукописное подчёркивание под заголовком — фирменный акцент «дневника». */
  underline?: boolean;
}) {
  return (
    <header className={css.heading}>
      <div>
        <h1>{title}</h1>
        {underline && (
          <Icon
            name="lq-underline"
            size={160}
            className={css.headingUnderline}
            aria-hidden="true"
          />
        )}
        {description && <p className={css.muted}>{description}</p>}
      </div>
      {action}
    </header>
  );
}

/** Секция с общим оформлением карточек. */
export function Panel({
  children,
  tone,
  testId,
}: {
  children: ReactNode;
  tone?: "blue" | "green" | "gold";
  /** data-testid панели для тестов. */
  testId?: string;
}) {
  return (
    <section className={css.panel} data-tone={tone} data-testid={testId}>
      {children}
    </section>
  );
}

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link className={css.iconLink} to={to} replace aria-label={label}>
      <Icon name="arrow-left" size={20} aria-hidden="true" />
    </Link>
  );
}

/** Ссылка с иконкой для переходов между экранами. */
export function IconLink({
  to,
  icon,
  children,
  testId,
  replace,
}: {
  replace?: boolean;
  to: string;
  icon: string;
  children: ReactNode;
  /** data-testid ссылки для тестов. */
  testId?: string;
}) {
  return (
    <Link
      className={css.iconLink}
      to={to}
      replace={replace}
      data-testid={testId}
    >
      <Icon name={icon} />
      {children}
    </Link>
  );
}

/** Заглушка запланированного раздела. */
export function Soon({
  title,
  icon = "sparkles",
}: {
  title: string;
  icon?: string;
}) {
  return (
    <Screen>
      <ScreenHeading title={title} />
      <Panel>
        <EmptyState
          title="Скоро"
          icon={icon}
          text="Этот раздел появится позже."
          action={<Link to="/today">Вернуться к делам</Link>}
        />
      </Panel>
    </Screen>
  );
}
