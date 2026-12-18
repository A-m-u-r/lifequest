import { useQuery } from "@tanstack/react-query";
import { Icon } from "@repo/ui/atoms/icon";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import type { ProgressBarColor } from "@repo/ui/atoms/progress-bar";
import { HelpTip } from "@repo/ui/molecules/help-tip";
import {
  heroQuery,
  HeroModel,
  HeroProgress,
  HeroProfileSkeleton,
} from "@/entities/hero";
import type { Hero } from "@/entities/hero";
import { QueryState } from "@/shared/ui/query-state";
import { Panel, Screen, ScreenHeading } from "@/shared/ui/screen";
import css from "./HeroPage.module.css";

/** Эмодзи-метки характеристик в том же порядке, что и статы героя. */
const statEmojis: Record<string, string> = {
  Здоровье: "❤️",
  Интеллект: "📚",
  Дисциплина: "💼",
  Работа: "💼",
  Финансы: "💰",
  Отдых: "☕",
  Саморазвитие: "🌱",
};

/** Цвет полосы характеристики по её метке (по умолчанию — синий). */
const statColors: Partial<Record<string, ProgressBarColor>> = {
  Здоровье: "error",
  Дисциплина: "warning",
  Работа: "warning",
};

/** Полоса одной характеристики героя (M21). */
function StatRow({
  label,
  value,
  levelSize,
}: {
  label: string;
  value: number;
  levelSize: number;
}) {
  const totalXp = Math.max(0, value);
  const level = Math.floor(totalXp / levelSize) + 1;
  const progress = totalXp % levelSize;
  return (
    <div className={css.stat} data-testid={`hero-stat-${label}`}>
      <div className={css.statHead}>
        <span>
          {statEmojis[label] && (
            <span aria-hidden="true">{statEmojis[label]}</span>
          )}
          {label}
        </span>
        <b>{level} уровень</b>
      </div>
      <ProgressBar
        value={(progress / levelSize) * 100}
        color={statColors[label] ?? "primary"}
        aria-label={`${label}: прогресс до уровня ${level + 1}`}
        aria-valuetext={`${progress} из ${levelSize} XP до уровня ${level + 1}`}
      />
      <div className={css.statProgress}>
        <span>
          {progress} / {levelSize} XP до уровня {level + 1}
        </span>
        <span>Всего {totalXp} XP</span>
      </div>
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
      <ScreenHeading title="Мой герой" />
      <QueryState query={profile} loading={<HeroProfileSkeleton />}>
        {(hero: Hero) => (
          <>
            <Panel testId="hero-profile-card">
              <HeroProgress hero={hero} />
            </Panel>
            <HeroModel
              tired={hero.state === "support" || hero.state === "sleep"}
              key={hero.id}
              id={hero.id}
            />
            <Panel>
              <div className={css.statsHeading}>
                <h2>Характеристики</h2>
                <HelpTip
                  ariaLabel="Как растут характеристики"
                  title="Как растут характеристики"
                  steps={[
                    {
                      text: "Выполняй дела и шаги с выбранной сферой, чтобы получать опыт в ней.",
                    },
                    {
                      text: `За каждые ${hero.xpToNext || 100} XP уровень характеристики повышается на один.`,
                    },
                    {
                      text: "Уровни показывают прогресс и пока не меняют награды или сложность.",
                    },
                  ]}
                />
              </div>
              {hero.stats.length ? (
                <div className={css.stats}>
                  {hero.stats.map((stat) => (
                    <StatRow
                      key={stat.label}
                      label={stat.label}
                      value={stat.value}
                      levelSize={hero.xpToNext > 0 ? hero.xpToNext : 100}
                    />
                  ))}
                </div>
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
                  label="Дела"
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
