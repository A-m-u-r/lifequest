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

/** Скелетоны списка под макет L01/L05 («Загружаем…»). */
export function SkeletonList({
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
        <Skeleton key={index} width="100%" height={52} />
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
