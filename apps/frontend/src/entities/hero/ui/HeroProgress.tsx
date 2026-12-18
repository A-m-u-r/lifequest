import { Skeleton } from "@repo/ui/atoms/skeleton";
import { Icon } from "@repo/ui/atoms/icon";
import { ProgressCircle } from "@repo/ui/atoms/progress-circle";
import { portraits } from "@/entities/mascot";
import type { Hero } from "@/shared/api";
import { screenCss as css } from "@/shared/ui/screen";
import styles from "./HeroProgress.module.css";

const reactions = {
  idle: "",
  happy: "sparkles",
  level_up: "trophy",
  support: "heart",
  sleep: "moon",
};

/** Аватар спутника и кольцо опыта до следующего уровня. */
export function HeroProgress({
  hero,
  size = 124,
}: {
  hero?: Hero;
  size?: number;
}) {
  const percent =
    hero && hero.xpToNext > 0 ? Math.round((hero.xp / hero.xpToNext) * 100) : 0;
  return (
    <div
      className={styles.hero}
      role={hero ? undefined : "status"}
      aria-label={hero ? undefined : "Загружаем спутника…"}
      data-testid={hero ? "hero-progress-ring" : undefined}
      data-hero={hero?.id}
      data-state={hero?.state}
    >
      <ProgressCircle
        value={percent}
        size={size}
        strokeWidth={6}
        variant="primary"
        aria-label="Опыт до следующего уровня"
        aria-hidden={!hero || undefined}
        aria-valuetext={hero ? `${hero.xp} из ${hero.xpToNext} XP` : undefined}
      >
        {hero ? (
          <>
            <img
              className={styles.portrait}
              src={portraits[hero.id].src}
              alt={`Спутник ${hero.name}`}
              width={size}
              height={size}
            />
            {reactions[hero.state] && (
              <span className={styles.reaction}>
                <Icon name={reactions[hero.state]} size={16} />
              </span>
            )}
          </>
        ) : (
          <Skeleton width="100%" height="100%" border="50%" />
        )}
      </ProgressCircle>
      <div className={styles.details}>
        {hero ? (
          <>
            <strong>
              {hero.name} · уровень {hero.level}
            </strong>
            <span className={css.muted}>
              {hero.xp} / {hero.xpToNext} XP · {Math.min(100, percent)}%
            </span>
          </>
        ) : (
          <>
            <Skeleton width="min(100%, 152px)" height="1lh" />
            <Skeleton
              className={css.muted}
              width="min(100%, 132px)"
              height="1lh"
            />
          </>
        )}
      </div>
    </div>
  );
}
