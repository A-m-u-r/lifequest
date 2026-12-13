import { taskReturn } from "@/shared/lib/navigation";
import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Checkbox } from "@repo/ui/atoms/checkbox";
import { EmptyState } from "@repo/ui/molecules/empty-state";
import { tasksQuery, weekdays } from "@/entities/task";
import { AddTaskButton, TaskActions } from "@/features/task-editor";
import {
  CompletionModal,
  useToggleTaskDone,
} from "@/features/toggle-task-done";
import { localDate, weekday } from "@/shared/lib/calendar";
import { QueryState, SkeletonList } from "@/shared/ui/query-state";
import {
  IconLink,
  Panel,
  Screen,
  ScreenHeading,
  screenCss as css,
} from "@/shared/ui/screen";

/** Повторяющиеся привычки с отметкой для текущего дня. */
export default function HabitsPage() {
  const [params] = useSearchParams();
  const { backTo, backLabel } = taskReturn(params);
  const date = localDate();
  const habits = useQuery(tasksQuery("habit", date));
  const completion = useToggleTaskDone(date);
  return (
    <Screen>
      <IconLink to={backTo} replace icon="arrow-left">
        {backLabel}
      </IconLink>
      <ScreenHeading title="Привычки" action={<AddTaskButton kind="habit" />} />
      <Panel>
        <QueryState query={habits} loading={<SkeletonList />}>
          {(items) =>
            items.length ? (
              items.map((habit) => {
                const scheduled = habit.weekdays?.includes(weekday(date));
                return (
                  <section className={css.entry} key={habit.id}>
                    <div className={css.row}>
                      <h2>{habit.title}</h2>
                      <span className={css.positive}>+{habit.xpReward} XP</span>
                    </div>
                    <p className={css.muted}>
                      {weekdays
                        .filter(({ id }) => habit.weekdays?.includes(id))
                        .map(({ label }) => label)
                        .join(" · ")}
                    </p>
                    <div className={css.row}>
                      {scheduled ? (
                        <Checkbox
                          checked={habit.done}
                          disabled={completion.pending}
                          onChange={() => completion.toggle(habit)}
                        >
                          Выполнено сегодня
                        </Checkbox>
                      ) : (
                        <span className={css.muted}>Сегодня без повтора</span>
                      )}
                      <TaskActions task={habit} />
                    </div>
                  </section>
                );
              })
            ) : (
              <EmptyState
                data-testid="habits-empty-state"
                icon="repeat"
                title="Пока нет привычек"
                text="Выбери действие и дни повтора."
              />
            )
          }
        </QueryState>
      </Panel>
      <CompletionModal {...completion} />
    </Screen>
  );
}
