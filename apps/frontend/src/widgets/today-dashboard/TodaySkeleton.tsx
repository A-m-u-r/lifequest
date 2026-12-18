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
        <Skeleton width="min(100%, 112px)" height="1lh" />
      </h2>
      <span className={css.level}>
        <Skeleton width="72px" height="1lh" />
      </span>
      <strong>
        <Skeleton width="88px" height="1lh" />
      </strong>
      <div className={css.progress}>
        <Skeleton className={css.loadingTrack} height={12} />
        <b>
          <Skeleton width="3ch" height="1lh" />
        </b>
      </div>
    </div>
  );
}

export function DailyTasksSkeleton() {
  return (
    <div
      className={css.loadingTasks}
      role="status"
      aria-label="Загружаем дела…"
      data-testid="query-skeleton"
    >
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} height={64} border="16px" />
      ))}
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
      <div className={css.plan}>
        <section className={css.quests}>
          <div className={css.heading}>
            <h2>Дела на сегодня</h2>
          </div>
          <DailyTasksSkeleton />
        </section>
        <Skeleton className={css.start} height={48} />
      </div>
    </div>
  );
}
