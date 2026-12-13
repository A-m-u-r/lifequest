import { NavLink, useLocation } from "react-router";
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
  { path: "/rewards", related: [], icon: "gift", title: "Награды" },
];

/** Нижняя навигация по основным разделам. */
export default function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav className={css.nav} aria-label="Основные разделы">
      {sections.map(({ path, related, icon, title }) => {
        const active = [path, ...related].some(
          (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
        );
        return (
          <NavLink
            key={path}
            to={path}
            className={css.item}
            data-testid={`bottom-nav-${path.slice(1)}`}
            data-current={active}
            aria-current={active ? "page" : undefined}
          >
            <Icon name={icon} size={20} />
            <span>{title}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
