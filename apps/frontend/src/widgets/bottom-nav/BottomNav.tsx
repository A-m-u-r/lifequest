import { startTransition, useOptimistic } from "react";
import { Link, useLocation } from "react-router";
import { Icon } from "@repo/ui/atoms/icon";
import css from "./BottomNav.module.css";

const sections = [
  {
    path: "/today",
    related: ["/tasks", "/habits"],
    icon: "calendar-days",
    title: "Сегодня",
  },
  { path: "/goals", related: [], icon: "target", title: "Цели" },
  { path: "/hero", related: ["/achievements"], icon: "cat", title: "Герой" },
];

/** Нижняя навигация по основным разделам. */
export default function BottomNav() {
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
          to={path}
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
        </Link>
      ))}
    </nav>
  );
}
