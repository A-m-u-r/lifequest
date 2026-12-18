import { Skeleton } from "@repo/ui/atoms/skeleton";
import { Panel } from "@/shared/ui/screen";
import css from "./QueryState.module.css";

export function FieldSkeleton() {
  return (
    <div
      className={css.skeletonRewardText}
      role="status"
      aria-label="Загружаем поле"
    >
      <Skeleton width="38%" height={18} />
      <Skeleton height={44} />
    </div>
  );
}

export function FormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className={css.skeletonCards}>
      {Array.from({ length: fields }, (_, i) => (
        <FieldSkeleton key={i} />
      ))}
      <Skeleton width="min(100%, 160px)" height={44} />
    </div>
  );
}

export function DetailSkeleton({ kind }: { kind: "task" | "edit" | "goal" }) {
  if (kind === "task")
    return (
      <>
        <div
          className={css.skeletonRewardText}
          role="status"
          aria-label="Загружаем дело"
        >
          <Skeleton width={166} height={22} border="99px" />
          <Skeleton
            width="70%"
            height="calc(var(--text-3xl) * var(--leading-tight))"
          />
        </div>
        <Panel>
          <div>
            {[40, 48].map((height) => (
              <div
                key={height}
                className={css.rewardProgress}
                style={{ height, justifyContent: "space-between" }}
              >
                <Skeleton width="29%" height={18} />
                <Skeleton width="34%" height={18} />
              </div>
            ))}
          </div>
          <Skeleton height={88} border="var(--radius-md)" />
          <Skeleton height={46} border="var(--radius-md)" />
        </Panel>
      </>
    );
  return (
    <>
      <Skeleton
        width="70%"
        height="calc(var(--text-3xl) * var(--leading-tight))"
      />
      {kind === "goal" && <Skeleton width="38%" height={20} />}
      <Panel>
        {kind === "edit" ? (
          <FormSkeleton fields={3} />
        ) : (
          <>
            <Skeleton width="52%" height={22} />
            {kind === "goal" && <Skeleton height={8} />}
            <Skeleton height={18} />
            <Skeleton width="65%" height={18} />
          </>
        )}
      </Panel>
      {kind === "goal" && (
        <Panel>
          <Skeleton width="55%" height={26} />
          <Skeleton height={40} />
          <Skeleton height={48} />
          <Skeleton height={48} />
        </Panel>
      )}
    </>
  );
}

export function SettingsSkeleton() {
  return (
    <div
      className={css.skeletonCards}
      role="status"
      aria-label="Загружаем настройки"
    >
      <Panel>
        <Skeleton width="38%" height={16} />
        <FieldSkeleton />
        <Skeleton height={56} />
      </Panel>
      <Panel>
        <Skeleton width="45%" height={16} />
        <Skeleton height={44} />
        <Skeleton height={44} />
      </Panel>
    </div>
  );
}

export function RewardProgressSkeleton() {
  return (
    <div
      className={css.rewardProgress}
      role="status"
      aria-label="Загружаем прогресс награды"
    >
      <Skeleton width={48} height={48} />
      <div className={css.skeletonRewardText}>
        <Skeleton width="65%" height={18} />
        <Skeleton height={8} />
      </div>
    </div>
  );
}
