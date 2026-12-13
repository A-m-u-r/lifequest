import { taskReturn, returnLink } from "@/shared/lib/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  useMatch,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import { Button } from "@repo/ui/atoms/button";
import { taskQuery } from "@/entities/task";
import { walletQuery } from "@/entities/wallet";
import { TaskForm, TaskActions } from "@/features/task-editor";
import {
  CompletionModal,
  useToggleTaskDone,
} from "@/features/toggle-task-done";
import { displayDate, localDate } from "@/shared/lib/calendar";
import { QueryState } from "@/shared/ui/query-state";
import {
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
  const wallet = useQuery(walletQuery);
  const editing = Boolean(useMatch("/tasks/:id/edit"));
  const completion = useToggleTaskDone(date);
  const navigate = useNavigate();
  const path = `/tasks/${encodeURIComponent(id)}`;
  const details = returnLink(path, backTo);
  return (
    <Screen>
      <IconLink to={editing ? details : backTo} replace icon="arrow-left">
        {editing ? "К карточке" : backLabel}
      </IconLink>
      <QueryState query={task}>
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
                    {item.date ? displayDate(item.date) : "Без даты"}
                  </p>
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
                      Дело засчитано один раз: XP и монеты уже начислены, отмена
                      отметки вернёт их обратно.
                    </p>
                  )}
                  <div className={css.row}>
                    <IconLink
                      to={returnLink(`${path}/edit`, backTo)}
                      icon="pencil"
                    >
                      Редактировать
                    </IconLink>
                    <TaskActions
                      task={item}
                      onDeleted={() => navigate(backTo, { replace: true })}
                    />
                  </div>
                </>
              )}
            </Panel>
          </>
        )}
      </QueryState>
      {task.data?.done && completion.result && (
        <Panel tone="green" testId="task-card-result">
          <h2>Результат</h2>
          <p className={css.positive}>
            +{task.data.xpReward} XP · +{Math.floor(task.data.xpReward / 2)}{" "}
            монет
          </p>
          <QueryState query={wallet}>
            {({ coins }) => <p>Теперь {coins} монет на счету.</p>}
          </QueryState>
          <IconLink to="/rewards" icon="gift">
            К наградам
          </IconLink>
        </Panel>
      )}
      <CompletionModal {...completion} />
    </Screen>
  );
}
