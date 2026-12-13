import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { EmptyState } from "@repo/ui/molecules/empty-state";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import { spheresQuery } from "@/entities/catalog";
import { goalsQuery } from "@/entities/goal";
import { CreateGoalButton } from "@/features/goal-editor";
import { StreakActions } from "@/features/streak-actions";
import { displayDate } from "@/shared/lib/calendar";
import { QueryState } from "@/shared/ui/query-state";
import {
  Panel,
  Screen,
  ScreenHeading,
  screenCss as css,
} from "@/shared/ui/screen";

/** Цели по жизненным сферам и настройки ритма. */
export default function GoalsPage() {
  const goals = useQuery(goalsQuery);
  const spheres = useQuery(spheresQuery);
  return (
    <Screen>
      <ScreenHeading title="Цели" action={<CreateGoalButton />} />
      <QueryState query={goals}>
        {(items) =>
          items.length ? (
            items.map((goal) => (
              <Panel key={goal.id}>
                <div className={css.row}>
                  <span className={css.muted}>
                    {spheres.data?.find(({ id }) => id === goal.sphereId)?.name}
                  </span>
                  <strong>{goal.progress}%</strong>
                </div>
                <h2>
                  <Link to={`/goals/${encodeURIComponent(goal.id)}`}>
                    {goal.title}
                  </Link>
                </h2>
                <ProgressBar
                  value={goal.progress}
                  aria-label={`Прогресс: ${goal.title}`}
                />
                <p className={css.muted}>До {displayDate(goal.deadline)}</p>
              </Panel>
            ))
          ) : (
            <Panel>
              <EmptyState
                data-testid="goals-empty-state"
                icon="target"
                title="Пока нет целей"
                text="Добавь босс-цель и разбей её на шаги."
              />
            </Panel>
          )
        }
      </QueryState>
      <StreakActions />
    </Screen>
  );
}
