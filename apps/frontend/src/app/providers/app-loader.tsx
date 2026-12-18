import { Skeleton } from "@repo/ui/atoms/skeleton";
import { useLocation } from "react-router";
import { TabSkeleton } from "../layouts/app-layout/TabSkeleton";
import { PageSkeleton } from "../layouts/app-layout/PageSkeleton";
import { FocusSkeleton } from "@/widgets/today-dashboard/FocusSkeleton";
import css from "./app-loader.module.css";

export function AppLoader() {
  const { pathname, search } = useLocation();
  const tab = ["/today", "/hero", "/goals"].includes(pathname);
  return (
    <div
      className={css.loader}
      role="status"
      aria-label="Загрузка страницы"
      data-testid="query-loading"
    >
      <Skeleton width={130} height={24} />
      {pathname === "/today" && search === "?focus=1" ? (
        <FocusSkeleton />
      ) : tab ? (
        <TabSkeleton path={pathname} />
      ) : (
        <PageSkeleton path={pathname} />
      )}
    </div>
  );
}
