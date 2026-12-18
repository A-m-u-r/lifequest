import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router";
import { Checkbox } from "@repo/ui/atoms/checkbox";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import { goalQuery } from "@/entities/goal";
import { tasksQuery, weekdays } from "@/entities/task";
import {
  AddGoalStepButton,
  GoalActions,
  GoalPlanButton,
  GoalReward,
  useToggleStep,
} from "@/features/goal-editor";
import { AddTaskButton, TaskActions } from "@/features/task-editor";
import {
  CompletionModal,
  useToggleTaskDone,
} from "@/features/toggle-task-done";
import { displayDate, localDate, weekday } from "@/shared/lib/calendar";
import {
  DetailSkeleton,
  SkeletonEntry,
  QueryState,
} from "@/shared/ui/query-state";
import {
  IconLink,
  Panel,
  Screen,
  ScreenHeading,
  screenCss as css,
} from "@/shared/ui/screen";
import styles from "./GoalDetailsPage.module.css";

/** Босс-цель, прогресс, подзадачи и гранд-награда. */
export default function GoalDetailsPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const date = localDate();
  const goal = useQuery(goalQuery(id));
  const habits = useQuery(tasksQuery("habit", date));
  const canSuggestPlan =
    goal.data?.steps.length === 0 &&
    habits.isSuccess &&
    !habits.data.some((habit) => habit.goalId === id);
  const toggle = useToggleStep();
  const completion = useToggleTaskDone(date);
  return (
    <Screen>
      <IconLink to="/goals" icon="arrow-left">
        Все цели
      </IconLink>
      <QueryState query={goal} loading={<DetailSkeleton kind="goal" />}>
        {(current) => (
          <>
            <ScreenHeading
              title={current.title}
              description={
                current.deadline
                  ? `Срок · ${displayDate(current.deadline)}`
                  : "Без срока"
              }
              action={
                <GoalActions
                  goal={current}
                  onDeleted={() => navigate("/goals", { replace: true })}
                />
              }
            />
            {current.steps.length > 0 && (
              <Panel tone="blue">
                <div className={css.row}>
                  <h2>Завершено этапов</h2>
                  <strong>{current.progress}%</strong>
                </div>
                <ProgressBar
                  value={current.progress}
                  aria-label="Прогресс цели"
                />
                <p className={css.muted}>
                  Процент показывает завершённые этапы. Регулярные действия
                  отмечаются отдельно и не закрывают цель автоматически.
                </p>
              </Panel>
            )}
            <Panel>
              <div className={styles.header}>
                <h2>План достижения</h2>
                <GoalPlanButton
                  goal={current}
                  visible={canSuggestPlan}
                />
              </div>
              <p className={css.muted}>
                Этапы — разовые результаты на пути к цели, например пройти курс.
                По выполненным этапам считается прогресс.
              </p>
              {canSuggestPlan && (
                <p className={css.muted}>
                  ИИ предложит план, а ты выберешь подходящие пункты.
                </p>
              )}
              <ul>
                {current.steps.map((step) => (
                  <li key={step.id} className={css.entry}>
                    <div className={styles.stepRow}>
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
                      <span className={`${css.positive} ${styles.stepReward}`}>
                        +{step.xpReward} XP
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
              <AddGoalStepButton id={id} goalTitle={current.title} />
            </Panel>
            <Panel>
              <div className={styles.header}>
                <h2>Повторяющиеся действия</h2>
                <AddTaskButton
                  kind="habit"
                  goalId={current.id}
                  sphereId={current.sphereId}
                  label="Добавить вручную"
                  variant="secondary"
                />
              </div>
              <p className={css.muted}>
                Регулярные действия помогают двигаться к цели: например,
                заниматься по будням. В выбранные дни они появятся в разделе
                «Сегодня».
              </p>
              <QueryState
                query={habits}
                loading={<SkeletonEntry rows={2} label="Загружаем привычки…" />}
              >
                {(items) => {
                  const linked = items.filter(
                    (item) => item.goalId === current.id,
                  );
                  return linked.length ? (
                    <ul className={styles.habits}>
                      {linked.map((habit) => {
                        const due = habit.weekdays?.includes(weekday(date));
                        const schedule =
                          habit.weekdays?.length === 7
                            ? "Каждый день"
                            : weekdays
                                .filter(({ id: day }) =>
                                  habit.weekdays?.includes(day),
                                )
                                .map(({ label }) => label)
                                .join(", ");
                        return (
                          <li key={habit.id} className={styles.habit}>
                            <div className={styles.habitLine}>
                              {due ? (
                                <Checkbox
                                  checked={habit.done}
                                  isPending={completion.pendingIds.includes(
                                    habit.id,
                                  )}
                                  onChange={() => completion.toggle(habit)}
                                >
                                  {habit.title}
                                </Checkbox>
                              ) : (
                                <strong>{habit.title}</strong>
                              )}
                              <TaskActions task={habit} />
                            </div>
                            <p className={css.muted}>
                              {schedule || "Дни не выбраны"} ·{" "}
                              +{habit.xpReward}&nbsp;XP
                              {due
                                ? " · сегодня"
                                : " · сегодня не запланировано"}
                            </p>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className={css.muted}>
                      Пока нет повторяющихся действий.
                    </p>
                  );
                }}
              </QueryState>
            </Panel>
            <GoalReward goal={current} />
          </>
        )}
      </QueryState>
      <CompletionModal {...completion} />
    </Screen>
  );
}
