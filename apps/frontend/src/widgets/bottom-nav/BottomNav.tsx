import { startTransition, useOptimistic } from "react";
import { Link, useLocation } from "react-router";
import { Icon } from "@repo/ui/atoms/icon";
import css from "./BottomNav.module.css";

const sections = [
  {
    path: "/today",
    related: [],
    icon: "calendar-days",
    title: "Сегодня",
  },
  { path: "/tasks", related: ["/habits"], icon: "list-checks", title: "Дела" },
  { path: "/goals", related: [], icon: "target", title: "Цели" },
  {
    path: "/party",
    related: ["/challenges"],
    icon: "users-round",
    title: "Друзья",
  },
  { path: "/hero", related: ["/achievements"], icon: "cat", title: "Герой" },
];

/** Нижняя навигация по основным разделам. */
export default function BottomNav({
  invitations = 0,
  challengesOnly = false,
}: {
  invitations?: number;
  challengesOnly?: boolean;
}) {
  const { pathname } = useLocation();
  const current = sections.findIndex(({ path, related }) =>
    [path, ...related].some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    ),
  );
  // Подсветка двигается сразу, даже если следующий раздел ещё загружается.
  const [selected, select] = useOptimistic(current);
  return (
    <nav
      className={css.nav}
      aria-label="Основные разделы"
      data-selected={selected}
    >
      {sections.map(({ path, icon, title }, index) => (
        <Link
          key={path}
          to={
            path === "/party" && challengesOnly ? "/party?tab=challenges" : path
          }
          aria-label={
            path === "/party" && invitations
              ? `Друзья, новых приглашений: ${invitations}`
              : undefined
          }
          className={css.item}
          data-testid={`bottom-nav-${path.slice(1)}`}
          data-current={selected === index}
          aria-current={current === index ? "page" : undefined}
          onClick={(event) => {
            if (
              event.button !== 0 ||
              event.metaKey ||
              event.ctrlKey ||
              event.altKey ||
              event.shiftKey
            )
              return;
            startTransition(() => select(index));
          }}
        >
          <Icon name={icon} size={20} />
          <span>{title}</span>
          {path === "/party" && invitations > 0 && (
            <b aria-hidden="true">{invitations > 99 ? "99+" : invitations}</b>
          )}
        </Link>
      ))}
    </nav>
  );
}
