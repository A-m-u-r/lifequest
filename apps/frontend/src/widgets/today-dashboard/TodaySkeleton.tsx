import { useEffect, useRef, useState, type ReactNode } from "react";
import { localDate } from "@/shared/lib/calendar";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import css from "./TodayDashboard.module.css";

export function CompanionSkeleton() {
  return <Skeleton className={css.companionImage} border="50%" />;
}

export function DailyHeroSkeleton() {
  return (
    <div className={css.stats} role="status" aria-label="Загружаем спутника">
      <div className={css.portrait}>
        <CompanionSkeleton />
      </div>
      <h2>
        <Skeleton width="min(100%, 112px)" height="1.2em" />
      </h2>
      <Skeleton className={css.loadingLevel} border="var(--radius-pill)" />
      <strong>
        <Skeleton width="88px" height="calc(1em * var(--leading-body))" />
      </strong>
      <div className={css.progress}>
        <Skeleton className={css.loadingTrack} height={12} />
        <Skeleton className={css.loadingPercent} border="var(--radius-pill)" />
      </div>
    </div>
  );
}

const layoutKey = "lifequest.today.layout";

function readLayout() {
  try {
    const layout = JSON.parse(sessionStorage.getItem(layoutKey) ?? "null");
    if (
      layout?.date === localDate() &&
      layout.width === window.innerWidth &&
      Number.isInteger(layout.count) &&
      layout.count >= 0 &&
      layout.count <= 100 &&
      layout.height > 0 &&
      layout.height < 20000
    )
      return layout as { count: number; height: number; start: boolean };
  } catch {
    // Хранилище может быть недоступно в приватном режиме.
  }
  return { count: 3, height: undefined, start: true };
}

function PlanSkeleton() {
  const [{ count, height, start }] = useState(readLayout);
  return (
    <>
      <section
        className={`${css.quests} ${css.loadingPlan}`}
        style={{ height }}
      >
        <div className={css.heading}>
          <h2>Дела на сегодня</h2>
        </div>
        <div
          className={css.loadingTasks}
          role="status"
          aria-label="Загружаем дела…"
          data-testid="query-skeleton"
        >
          {Array.from({ length: count || 1 }, (_, i) => (
            <Skeleton key={i} height={height ? undefined : 64} border="16px" />
          ))}
        </div>
      </section>
      {start && <Skeleton className={css.start} height={48} />}
    </>
  );
}

export function DailyPlan({
  pending = true,
  count,
  start,
  children,
}: {
  pending?: boolean;
  count?: number;
  start?: boolean;
  children?: ReactNode;
}) {
  const plan = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const section = plan.current?.firstElementChild;
    if (
      pending ||
      count === undefined ||
      !section ||
      typeof ResizeObserver === "undefined"
    )
      return;
    // Сохраняем только геометрию, без названий и идентификаторов дел.
    const observer = new ResizeObserver(([entry]) => {
      const height = entry?.borderBoxSize?.[0]?.blockSize;
      if (!height) return;
      try {
        sessionStorage.setItem(
          layoutKey,
          JSON.stringify({
            date: localDate(),
            width: window.innerWidth,
            count,
            height,
            start,
          }),
        );
      } catch {
        // При следующей загрузке останется стандартный скелетон.
      }
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, [pending, count, start]);
  return (
    <div className={css.plan} ref={plan}>
      {pending ? <PlanSkeleton /> : children}
    </div>
  );
}

export function TodaySkeleton() {
  return (
    <div className={css.dashboard}>
      <section className={css.hero}>
        <h1>Сегодня</h1>
        <p className={css.subtitle}>Твой следующий шаг</p>
        <DailyHeroSkeleton />
      </section>
      <DailyPlan />
    </div>
  );
}
