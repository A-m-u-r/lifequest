import { Spinner } from "@repo/ui/atoms/spinner";
import css from "./app-loader.module.css";

export function AppLoader() {
  return (
    <div className={css.loader} data-testid="query-loading">
      <Spinner />
      <span aria-hidden="true">Загрузка…</span>
    </div>
  );
}
