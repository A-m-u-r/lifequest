import { Link } from "react-router";
import { Panel, ScreenHeading, screenCss as css } from "@/shared/ui/screen";

/** У текущего аккаунта нет доступа к этому разделу. */
export default function ForbiddenPage() {
  return (
    <main className={css.public}>
      <Panel>
        <ScreenHeading
          title="403 — Доступ запрещён"
          description="У текущего аккаунта нет доступа к этому разделу."
        />
        <Link to="/">На главную</Link>
      </Panel>
    </main>
  );
}
