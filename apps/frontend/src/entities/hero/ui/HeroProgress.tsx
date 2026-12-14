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
  size = 102,
}: {
  hero: Hero;
  size?: number;
}) {
  const percent =
    hero.xpToNext > 0 ? Math.round((hero.xp / hero.xpToNext) * 100) : 0;
  return (
    <div
      className={styles.hero}
      data-testid="hero-progress-ring"
      data-hero={hero.id}
      data-state={hero.state}
    >
      <ProgressCircle
        value={percent}
        size={size}
        strokeWidth={6}
        variant="primary"
        aria-label="Опыт до следующего уровня"
        aria-valuetext={`${hero.xp} из ${hero.xpToNext} XP`}
      >
        <span className={styles.avatar}>
          <img
            className={styles.portrait}
            src={portraits[hero.id].src}
            alt={`Спутник ${hero.name}`}
            width={Math.round(size * 0.5)}
            height={Math.round(size * 0.5)}
          />
        </span>
        {reactions[hero.state] && (
          <span className={styles.reaction}>
            <Icon name={reactions[hero.state]} size={16} />
          </span>
        )}
      </ProgressCircle>
      <div className={styles.details}>
        <strong>
          {hero.name} · уровень {hero.level}
        </strong>
        <span className={css.muted}>
          {hero.xp} / {hero.xpToNext} XP · {Math.min(100, percent)}%
        </span>
      </div>
    </div>
  );
}
