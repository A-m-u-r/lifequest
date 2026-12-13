import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router";
import { Checkbox } from "@repo/ui/atoms/checkbox";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import { goalQuery } from "@/entities/goal";
import { AddGoalStepButton, useToggleStep } from "@/features/goal-editor";
import { displayDate } from "@/shared/lib/calendar";
import { QueryState } from "@/shared/ui/query-state";
import {
  IconLink,
  Panel,
  Screen,
  ScreenHeading,
  screenCss as css,
} from "@/shared/ui/screen";

/** Босс-цель, прогресс, подзадачи и гранд-награда. */
export default function GoalDetailsPage() {
  const { id = "" } = useParams();
  const goal = useQuery(goalQuery(id));
  const toggle = useToggleStep();
  return (
    <Screen>
      <IconLink to="/goals" icon="arrow-left">
        Все цели
      </IconLink>
      <QueryState query={goal}>
        {(current) => (
          <>
            <ScreenHeading
              title={current.title}
              description={`Дедлайн · ${displayDate(current.deadline)}`}
            />
            <Panel tone="blue">
              <div className={css.row}>
                <h2>Прогресс цели</h2>
                <strong>{current.progress}%</strong>
              </div>
              <ProgressBar
                value={current.progress}
                aria-label="Прогресс цели"
              />
            </Panel>
            <Panel>
              <div className={css.row}>
                <h2>Шаги</h2>
                <AddGoalStepButton id={id} />
              </div>
              {!current.steps.length && (
                <p className={css.muted}>Добавь первый шаг к цели.</p>
              )}
              <ul>
                {current.steps.map((step) => (
                  <li key={step.id} className={css.entry}>
                    <div className={css.row}>
                      <Checkbox
                        data-testid={`goal-step-done-${step.id}`}
                        checked={step.done}
                        disabled={toggle.isPending}
                        onChange={(done) =>
                          toggle.mutate({ id: step.id, done })
                        }
                      >
                        {step.title}
                      </Checkbox>
                      <span className={css.positive}>+{step.xpReward} XP</span>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
            {current.grandReward && (
              <Panel tone="gold">
                <h2>Гранд-награда</h2>
                <p>{current.grandReward}</p>
              </Panel>
            )}
          </>
        )}
      </QueryState>
    </Screen>
  );
}
