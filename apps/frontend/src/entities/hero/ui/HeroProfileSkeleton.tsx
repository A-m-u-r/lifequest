import { Skeleton } from "@repo/ui/atoms/skeleton";
import { HeroProgress } from "./HeroProgress";
import css from "./HeroProfileSkeleton.module.css";
import styles from "./model/HeroModel.module.css";
import { Panel } from "@/shared/ui/screen";

export function HeroProfileSkeleton() {
  return (
    <>
      <Panel testId="hero-profile-loading">
        <HeroProgress />
      </Panel>
      <Skeleton
        width="100%"
        className={styles.modelFrame}
        border="var(--radius-lg)"
      />
      <Panel>
        <Skeleton width="170px" height={36} />
        <div
          role="status"
          aria-label="Загружаем характеристики…"
          className={css.statRows}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className={css.statRow}>
              <Skeleton
                width="60%"
                height="calc(var(--text-sm) * var(--leading-body))"
              />
              <Skeleton height="var(--sp-2)" />
              <Skeleton
                width="80%"
                height="calc(var(--text-xs) * var(--leading-body))"
              />
            </div>
          ))}
        </div>
      </Panel>
    </>
  );
}
