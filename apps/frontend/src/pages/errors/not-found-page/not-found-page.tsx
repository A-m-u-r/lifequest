import { Link } from "react-router";
import { Panel, ScreenHeading, screenCss as css } from "@/shared/ui/screen";

/** Проверь адрес или вернись на главную. */
export default function NotFoundPage() {
  return (
    <main className={css.public}>
      <Panel>
        <ScreenHeading
          title="404 — Страница не найдена"
          description="Проверь адрес или вернись на главную."
        />
        <Link to="/">На главную</Link>
      </Panel>
    </main>
  );
}
