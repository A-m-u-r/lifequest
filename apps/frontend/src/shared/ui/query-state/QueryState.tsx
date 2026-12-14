import type { ReactNode } from "react";
import { Button } from "@repo/ui/atoms/button";
import { Spinner } from "@repo/ui/atoms/spinner";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { EmptyState } from "@repo/ui/molecules/empty-state";
import { errorMessage } from "@/shared/lib/mutations";
import css from "./QueryState.module.css";

interface QuerySnapshot<Value> {
  data: Value | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => Promise<unknown>;
}

/** Индикатор загрузки маршрута или отдельного блока. */
export function LoadingState() {
  return (
    <div className={css.loading} role="status" data-testid="query-loading">
      <Spinner /> Загрузка…
    </div>
  );
}

/** Строка-запись: заголовок, подпись и короткая метка — под `.entry` экрана. */
export function SkeletonEntry({
  rows = 3,
  label = "Загружаем…",
}: {
  rows?: number;
  label?: string;
}) {
  return (
    <div
      className={css.skeleton}
      role="status"
      aria-label={label}
      data-testid="query-skeleton"
    >
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className={css.skeletonRow}>
          <Skeleton width="55%" height={18} />
          <Skeleton width="64px" height={14} />
        </div>
      ))}
    </div>
  );
}

/** Карточка цели «сфера → заголовок → прогресс» из /goals. */
export function SkeletonCard({
  cards = 3,
  label = "Загружаем…",
}: {
  cards?: number;
  label?: string;
}) {
  return (
    <div
      className={css.skeletonCards}
      role="status"
      aria-label={label}
      data-testid="query-skeleton"
    >
      {Array.from({ length: cards }, (_, index) => (
        <div key={index} className={css.skeletonGoal}>
          <div className={css.skeletonRow}>
            <Skeleton width="30%" height={12} />
            <Skeleton width="72px" height={20} border="var(--radius-pill)" />
          </div>
          <Skeleton width="75%" height={20} />
          <div className={css.skeletonRow}>
            <Skeleton width="100%" height={8} border="var(--radius-pill)" />
            <Skeleton width="3ch" height={14} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Панель героя: аватар с кольцом опыта и подпись уровня — под карточку синего Panel. */
export function SkeletonHero({ label = "Загружаем…" }: { label?: string }) {
  return (
    <div className={css.skeletonHero} role="status" aria-label={label}>
      <Skeleton
        width={64}
        height={64}
        border="var(--radius-circle)"
        className={css.skeletonHeroRing}
      />
      <div className={css.skeletonHeroText}>
        <Skeleton width="55%" height={18} />
        <Skeleton width="40%" height={14} />
      </div>
    </div>
  );
}

/** Карточка награды: иконка, название с ценой и кнопка обмена справа. */
export function SkeletonRewardCard({
  cards = 3,
  label = "Загружаем…",
}: {
  cards?: number;
  label?: string;
}) {
  return (
    <div
      className={css.skeletonCards}
      role="status"
      aria-label={label}
      data-testid="query-skeleton"
    >
      {Array.from({ length: cards }, (_, index) => (
        <div key={index} className={css.skeletonRewardRow}>
          <Skeleton width={56} height={56} border="var(--radius-md)" />
          <div className={css.skeletonHeroText}>
            <Skeleton width="60%" height={16} />
            <Skeleton width="30%" height={12} />
          </div>
          <Skeleton width="110px" height={34} border="var(--radius-md)" />
        </div>
      ))}
    </div>
  );
}

/** Показывает данные и даёт повторить неудачный запрос. */
export function QueryState<Value>({
  query,
  children,
  loading = <LoadingState />,
}: {
  query: QuerySnapshot<Value>;
  children: (value: Value) => ReactNode;
  /** Загрузка: спиннер по умолчанию или скелетоны списка. */
  loading?: ReactNode;
}) {
  if (query.isPending) return loading;
  const error = query.isError && (
    <div role="alert" data-testid="query-error">
      <EmptyState
        icon="cloud-off"
        title="Не удалось загрузить"
        text={errorMessage(query.error)}
        action={
          <Button
            variant="secondary"
            data-testid="query-error-retry"
            onClick={() => void query.refetch()}
          >
            Повторить
          </Button>
        }
      />
    </div>
  );
  return (
    <>
      {error}
      {query.data !== undefined && children(query.data)}
    </>
  );
}
