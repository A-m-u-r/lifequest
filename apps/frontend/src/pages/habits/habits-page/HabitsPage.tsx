import { useQuery } from "@tanstack/react-query";
import { Icon } from "@repo/ui/atoms/icon";
import { Checkbox } from "@repo/ui/atoms/checkbox";
import { Chip } from "@repo/ui/atoms/chip";
import { EmptyState } from "@repo/ui/molecules/empty-state";
import { tasksQuery, weekdays, type Task } from "@/entities/task";
import { AddTaskButton, TaskActions } from "@/features/task-editor";
import {
  CompletionModal,
  useToggleTaskDone,
} from "@/features/toggle-task-done";
import { localDate, weekday } from "@/shared/lib/calendar";
import { QueryState, SkeletonEntry } from "@/shared/ui/query-state";
import { BackLink, Screen, ScreenHeading, screenCss } from "@/shared/ui/screen";
import css from "./HabitsPage.module.css";

/** Повторяющиеся привычки с отметкой для текущего дня. */
export default function HabitsPage() {
  const date = localDate();
  const habits = useQuery(tasksQuery("habit", date));
  const completion = useToggleTaskDone(date);
  const today = weekday(date);
  const scheduled = (habit: Task) => habit.weekdays?.includes(today);
  const due = habits.data?.filter(scheduled) ?? [];
  const done = due.filter((habit) => habit.done).length;
  return (
    <Screen>
      <div className={screenCss.listIntro}>
        <BackLink to="/today" label="Сегодня" />
        <ScreenHeading
          title="Привычки"
          description="Повторяются в выбранные дни — засчитываются каждый раз."
        />
        <AddTaskButton kind="habit" label="Добавить привычку" />
      </div>
      <section className={css.card}>
        <header className={css.cardHead}>
          <h2>
            <Icon name="repeat" size={16} />
            Расписание
          </h2>
          {habits.data && (
            <span className={css.count}>
              {due.length
                ? `${done} из ${due.length} сегодня`
                : `Всего ${habits.data.length}`}
            </span>
          )}
        </header>
        <QueryState
          query={habits}
          loading={<SkeletonEntry habits label="Загружаем привычки…" />}
        >
          {(items) =>
            items.length ? (
              <ul className={css.list}>
                {items.map((habit) => {
                  const dueToday = scheduled(habit);
                  return (
                    <li
                      className={css.row}
                      key={habit.id}
                      data-scheduled={dueToday ? "true" : undefined}
                      data-done={habit.done ? "true" : undefined}
                    >
                      <div className={css.line}>
                        <h3 className={css.title}>{habit.title}</h3>
                        <Chip kind="status" tone="success">
                          +{habit.xpReward} XP
                        </Chip>
                      </div>
                      <div className={css.days} aria-label="Дни повтора">
                        {weekdays.map(({ id, label }) => {
                          const active = habit.weekdays?.includes(id);
                          return (
                            <span
                              key={id}
                              className={css.day}
                              data-active={active ? "true" : undefined}
                              aria-current={id === today ? "date" : undefined}
                              aria-label={`${label}, ${active ? "есть повтор" : "без повтора"}`}
                            >
                              {label}
                            </span>
                          );
                        })}
                      </div>
                      <div className={css.actions}>
                        {dueToday ? (
                          <Checkbox
                            color="success"
                            checked={habit.done}
                            isPending={completion.pendingIds.includes(habit.id)}
                            onChange={() => completion.toggle(habit)}
                          >
                            Выполнено сегодня
                          </Checkbox>
                        ) : (
                          <span className={css.muted}>Сегодня без повтора</span>
                        )}
                        <TaskActions task={habit} />
                      </div>
                    </li>
                  );
                })}
              </ul>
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
      </section>
      <CompletionModal {...completion} />
    </Screen>
  );
}
