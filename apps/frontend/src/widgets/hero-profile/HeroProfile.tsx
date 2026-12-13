import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import { HeroProgress } from "@/entities/hero";
import type { Hero } from "@/entities/hero";
import { IconLink, Panel, screenCss as css } from "@/shared/ui/screen";
import styles from "./HeroProfile.module.css";

/** Характеристики и недельный прогресс из профиля. */
export default function HeroProfile({ hero }: { hero: Hero }) {
  return (
    <>
      <Panel tone="blue">
        <HeroProgress hero={hero} size={124} />
        <IconLink
          to="/hero/select"
          icon="refresh-cw"
          data-testid="hero-select-change"
        >
          Сменить спутника
        </IconLink>
      </Panel>
      <Panel>
        <h2 data-testid="hero-stats-list">Характеристики</h2>
        {hero.stats.length ? (
          hero.stats.map((stat) => (
            <div key={stat.label} className={styles.stat}>
              <div className={css.row}>
                <strong>{stat.label}</strong>
                <span>
                  {stat.value} / {stat.max}
                </span>
              </div>
              <ProgressBar
                value={stat.max > 0 ? (stat.value / stat.max) * 100 : 0}
                aria-label={stat.label}
              />
            </div>
          ))
        ) : (
          <p className={css.muted}>
            Характеристики появятся после первых выполненных дел.
          </p>
        )}
      </Panel>
      <Panel>
        <h2>Эта неделя</h2>
        <dl className={styles.metrics}>
          <div>
            <dt>Квесты</dt>
            <dd>{hero.weekly.completed}</dd>
          </div>
          <div>
            <dt>Регулярность</dt>
            <dd>{hero.weekly.regularity}%</dd>
          </div>
          <div>
            <dt>Опыт</dt>
            <dd>+{hero.weekly.xp} XP</dd>
          </div>
        </dl>
      </Panel>
      <Panel>
        <h2>Достижения</h2>
        <p className={css.muted}>Достижения и график XP появятся позже.</p>
      </Panel>
    </>
  );
}
