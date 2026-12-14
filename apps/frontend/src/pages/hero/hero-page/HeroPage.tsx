import { useQuery } from "@tanstack/react-query";
import { Icon } from "@repo/ui/atoms/icon";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import type { ProgressBarColor } from "@repo/ui/atoms/progress-bar";
import { heroQuery } from "@/entities/hero";
import { HeroProgress } from "@/entities/hero";
import type { Hero } from "@/entities/hero";
import { QueryState, SkeletonHero } from "@/shared/ui/query-state";
import { IconLink, Panel, Screen, ScreenHeading } from "@/shared/ui/screen";
import { HeroModel } from "./HeroModel";
import css from "./HeroPage.module.css";

/** Эмодзи-метки характеристик в том же порядке, что и статы героя. */
const statEmojis: Record<string, string> = {
  Здоровье: "❤️",
  Интеллект: "📚",
  Концентрация: "💼",
  Работа: "💼",
  Финансы: "💰",
  Саморазвитие: "🌱",
};

/** Цвет полосы характеристики по её метке (по умолчанию — синий). */
const statColors: Partial<Record<string, ProgressBarColor>> = {
  Здоровье: "error",
  Концентрация: "warning",
  Работа: "warning",
};

/** Полоса одной характеристики героя (M21). */
function StatRow({
  label,
  value,
  max,
}: {
  label: string;
  value: number;
  max: number;
}) {
  return (
    <div className={css.stat}>
      <div className={css.statHead}>
        <span>
          {statEmojis[label] && (
            <span aria-hidden="true">{statEmojis[label]}</span>
          )}
          {label}
        </span>
        <b>
          {value} / {max}
        </b>
      </div>
      <ProgressBar
        value={max > 0 ? (value / max) * 100 : 0}
        color={statColors[label] ?? "primary"}
        aria-label={label}
      />
    </div>
  );
}

function WeekMetric({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <div className={css.metric}>
      <Icon name={icon} size={18} />
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

/** Профиль текущего спутника: образ, характеристики и недельный прогресс. */
export default function HeroPage() {
  const profile = useQuery(heroQuery);
  return (
    <Screen>
      <ScreenHeading
        title="Мой герой"
        description="Твой спутник растёт вместе с делами."
      />
      <QueryState
        query={profile}
        loading={
          <Panel tone="blue" testId="hero-profile-loading">
            <SkeletonHero />
          </Panel>
        }
      >
        {(hero: Hero) => (
          <>
            <Panel tone="blue" testId="hero-profile-card">
              <HeroProgress hero={hero} size={124} />
              <IconLink
                to="/hero/select"
                icon="refresh-cw"
                testId="hero-select-change"
              >
                Сменить спутника
              </IconLink>
            </Panel>
            {hero.id !== "OWL" && <HeroModel key={hero.id} id={hero.id} />}
            <Panel>
              <h2>Характеристики</h2>
              {hero.stats.length ? (
                hero.stats.map((stat) => (
                  <StatRow
                    key={stat.label}
                    label={stat.label}
                    value={stat.value}
                    max={stat.max}
                  />
                ))
              ) : (
                <p className={css.muted}>
                  Характеристики появятся после первых выполненных дел.
                </p>
              )}
            </Panel>
            <Panel>
              <h2>Эта неделя</h2>
              <dl className={css.metrics}>
                <WeekMetric
                  icon="list-checks"
                  label="Квесты"
                  value={String(hero.weekly.completed)}
                />
                <WeekMetric
                  icon="flame"
                  label="Регулярность"
                  value={`${hero.weekly.regularity}%`}
                />
                <WeekMetric
                  icon="sparkles"
                  label="Опыт"
                  value={`+${hero.weekly.xp} XP`}
                />
              </dl>
            </Panel>
            <Panel>
              <h2>Достижения</h2>
              <p className={css.muted}>
                Достижения и график XP появятся позже.
              </p>
            </Panel>
          </>
        )}
      </QueryState>
    </Screen>
  );
}
