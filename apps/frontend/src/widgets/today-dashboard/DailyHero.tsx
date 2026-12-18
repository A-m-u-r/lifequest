import { memo } from "react";
import { Icon } from "@repo/ui/atoms/icon";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import { HeroModel, type Hero } from "@/entities/hero";
import { portraits } from "@/entities/mascot";
import { CompanionSkeleton } from "./TodaySkeleton";
import css from "./TodayDashboard.module.css";

const reactions = {
  idle: "",
  happy: "sparkles",
  level_up: "trophy",
  support: "heart",
  sleep: "moon",
};

export const DailyHero = memo(function DailyHero({
  hero,
  blocked,
}: {
  hero: Hero;
  blocked: boolean;
}) {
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
          tired={hero.state === "support" || hero.state === "sleep"}
          key={hero.id}
          id={hero.id}
          blocked={blocked}
          compact={{
            loading: <CompanionSkeleton />,
            fallback: (
              <img
                className={css.companionImage}
                src={portraits[hero.id].src}
                alt={`Спутник ${hero.name}`}
              />
            ),
          }}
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
});
