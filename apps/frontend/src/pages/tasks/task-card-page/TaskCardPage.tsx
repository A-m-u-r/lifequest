import { taskReturn, returnLink } from "@/shared/lib/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  useMatch,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import { Button } from "@repo/ui/atoms/button";
import { taskQuery, weekdays } from "@/entities/task";
import { goalQuery } from "@/entities/goal";
import { walletQuery } from "@/entities/wallet";
import { TaskForm, TaskActions } from "@/features/task-editor";
import {
  CompletionModal,
  useToggleTaskDone,
} from "@/features/toggle-task-done";
import { displayDate, localDate } from "@/shared/lib/calendar";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { DetailSkeleton, QueryState } from "@/shared/ui/query-state";
import {
  BackLink,
  IconLink,
  Panel,
  Screen,
  ScreenHeading,
  screenCss as css,
} from "@/shared/ui/screen";

/** Карточка и отдельный маршрут редактирования дела. */
export default function TaskCardPage() {
  const [params] = useSearchParams();
  const { backTo, backLabel } = taskReturn(params);
  const { id = "" } = useParams();
  const date = localDate();
  const task = useQuery(taskQuery(id, date));
  const goal = useQuery({
    ...goalQuery(task.data?.goalId ?? ""),
    enabled: Boolean(task.data?.goalId),
  });
  const wallet = useQuery(walletQuery);
  const editing = Boolean(useMatch("/tasks/:id/edit"));
  const completion = useToggleTaskDone(date);
  const navigate = useNavigate();
  const path = `/tasks/${encodeURIComponent(id)}`;
  const details = returnLink(path, backTo);
  return (
    <Screen>
      <BackLink
        to={editing ? details : backTo}
        label={editing ? "К карточке" : backLabel}
      />
      <QueryState
        query={task}
        loading={<DetailSkeleton kind={editing ? "edit" : "task"} />}
      >
        {(item) => (
          <>
            <ScreenHeading title={editing ? "Изменить дело" : item.title} />
            <Panel>
              {editing ? (
                <TaskForm
                  key={item.id}
                  initial={item}
                  onSaved={() => navigate(details, { replace: true })}
                />
              ) : (
                <>
                  <p className={css.muted}>
                    {item.kind === "habit"
                      ? item.weekdays?.length === 7
                        ? "Каждый день"
                        : `Повтор: ${
                            weekdays
                              .filter(({ id: day }) =>
                                item.weekdays?.includes(day),
                              )
                              .map(({ label }) => label)
                              .join(", ") || "дни не выбраны"
                          }`
                      : item.date
                        ? displayDate(item.date)
                        : "Без даты"}
                  </p>
                  {item.goalId && goal.isPending && (
                    <Skeleton width="65%" height={34} />
                  )}
                  {goal.data && (
                    <IconLink
                      to={`/goals/${encodeURIComponent(goal.data.id)}`}
                      icon="arrow-right"
                    >
                      Цель: {goal.data.title}
                    </IconLink>
                  )}
                  <p className={css.positive}>
                    +{item.xpReward} XP · +{Math.floor(item.xpReward / 2)} монет
                  </p>
                  <Button
                    data-testid="task-card-done-button"
                    onClick={() => completion.toggle(item)}
                    isPending={completion.pending}
                  >
                    {item.done ? "Отменить отметку" : "Выполнено"}
                  </Button>
                  {item.done && (
                    <p className={css.muted}>
                      {item.kind === "habit"
                        ? "Отметка засчитана за сегодня. Отмена спишет XP и монеты, если хватает остатка."
                        : "Дело засчитано один раз. Отмена спишет XP и монеты, если хватает остатка."}
                    </p>
                  )}
                  <TaskActions
                    task={item}
                    onDeleted={() => navigate(backTo, { replace: true })}
                  />
                </>
              )}
            </Panel>
          </>
        )}
      </QueryState>
      {task.data?.done && completion.latest?.earned && (
        <Panel tone="green" testId="task-card-result">
          <h2>Результат</h2>
          <IconLink to="/rewards" icon="gift">
            Магазин наград
          </IconLink>
          <p className={css.positive}>
            +{completion.latest.earned.xp} XP · +
            {completion.latest.earned.coins} монет
          </p>
          <QueryState
            query={wallet}
            loading={<Skeleton width="55%" height={22} />}
          >
            {({ coins }) => <p>Теперь {coins} монет на счету.</p>}
          </QueryState>
        </Panel>
      )}
      <CompletionModal {...completion} />
    </Screen>
  );
}
