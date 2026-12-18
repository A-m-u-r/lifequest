import { ProgressCircle } from "@repo/ui/atoms/progress-circle";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import css from "./Focus.module.css";

export const focusRing = { size: 240, strokeWidth: 11, className: css.ring };

export function FocusCompanionSkeleton() {
  return (
    <Skeleton className={css.loading} width="100%" height="100%" border="50%" />
  );
}

export function FocusSkeleton() {
  return (
    <section
      className={css.focus}
      role="status"
      aria-label="Загружаем фокус-сессию"
    >
      <Skeleton
        width="min(100%, 214px)"
        height="calc(14px * var(--leading-body) + 12px)"
        border="99px"
      />
      <Skeleton width="65%" height="calc(var(--title-size) * 1.2)" />
      <Skeleton width="min(100%, 280px)" height="22.5px" />
      <div className={css.center}>
        <ProgressCircle {...focusRing} value={0} aria-hidden="true">
          <div className={css.mascot}>
            <FocusCompanionSkeleton />
          </div>
        </ProgressCircle>
        <Skeleton
          className={css.clock}
          width="5ch"
          height="var(--clock-height)"
        />
      </div>
      <Skeleton width="100%" height="var(--finish-height)" border="99px" />
      <Skeleton width="152px" height="calc(var(--sp-5) + var(--sp-1))" />
    </section>
  );
}
