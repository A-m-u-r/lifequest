import { Icon } from "@repo/ui/atoms/icon";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { HeroModel, type Hero } from "@/entities/hero";
import { portraits } from "@/entities/mascot";
import css from "./TodayDashboard.module.css";

const reactions = {
  idle: "",
  happy: "sparkles",
  level_up: "trophy",
  support: "heart",
  sleep: "moon",
};

/** Скелетон DailyHero: те же блоки, что и у загруженного героя. */
export function DailyHeroSkeleton() {
  return (
    <div className={css.stats} role="status" aria-label="Загружаем спутника">
      <div className={css.portrait}>
        <span className={css.circleMask}>
          <Skeleton
            width="min(100%, 150px)"
            height="min(100%, 150px)"
            border="var(--radius-circle)"
          />
        </span>
      </div>
      <h2>
        <Skeleton width="140px" height={25} />
      </h2>
      <span className={css.level}>
        <Skeleton width="96px" height={22} border="var(--radius-pill)" />
      </span>
      <strong>
        <Skeleton width="88px" height={14} />
      </strong>
      <div className={css.progress}>
        <Skeleton width="100%" height={8} border="var(--radius-pill)" />
        <b>
          <Skeleton width="3ch" height={13} />
        </b>
      </div>
    </div>
  );
}

export function DailyHero({ hero, blocked }: { hero: Hero; blocked: boolean }) {
  const percent =
    hero.xpToNext > 0
      ? Math.min(100, Math.round((hero.xp * 100) / hero.xpToNext))
      : 0;
  return (
    <div
      className={css.stats}
      data-testid="hero-progress-ring"
      data-hero={hero.id}
      data-state={hero.state}
    >
      <div className={css.portrait}>
        <HeroModel
          key={hero.id}
          id={hero.id}
          blocked={blocked}
          poster={
            <img
              className={css.companionImage}
              src={portraits[hero.id].src}
              alt={`Спутник ${hero.name}`}
            />
          }
        />
        {reactions[hero.state] && (
          <span className={css.reaction}>
            <Icon name={reactions[hero.state]} />
          </span>
        )}
      </div>
      <h2>
        <Icon name="lq-sparkle" size={15} />
        {hero.name}
      </h2>
      <span className={css.level}>Уровень {hero.level}</span>
      <strong>
        {hero.xp} / {hero.xpToNext} XP
      </strong>
      <div className={css.progress}>
        <ProgressBar
          value={percent}
          color="success"
          aria-label="Опыт до следующего уровня"
          aria-valuetext={`${hero.xp} из ${hero.xpToNext} XP`}
        />
        <b>{percent}%</b>
      </div>
    </div>
  );
}
