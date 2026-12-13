import { returnLink } from "@/shared/lib/navigation";
import { Link } from "react-router";
import { Icon } from "@repo/ui/atoms/icon";
import { Checkbox } from "@repo/ui/atoms/checkbox";
import { EmptyState } from "@repo/ui/molecules/empty-state";
import { TaskActions } from "./TaskDialogs";
import type { Task } from "@/shared/api";
import { displayDate } from "@/shared/lib/calendar";
import { screenCss as css } from "@/shared/ui/screen";
import styles from "./TaskList.module.css";

interface Props {
  items: Task[];
  toggle: (task: Task) => void;
  pending: boolean;
  daily?: boolean;
  showDates?: boolean;
  habitList?: boolean;
}

/** Строки дел с отменяемой отметкой и действиями. */
export default function TaskList({
  items,
  toggle,
  pending,
  daily,
  showDates,
  habitList,
}: Props) {
  if (!items.length)
    return (
      <EmptyState
        data-testid={habitList ? "habits-empty-state" : "tasks-empty-state"}
        title={habitList ? "Пока нет привычек" : "Пока нет дел"}
        icon="list-checks"
        text={
          habitList
            ? "Добавь действие, которое хочешь повторять."
            : "Добавь квест или выбери готовый шаблон."
        }
      />
    );
  return (
    <ul className={daily ? styles.daily : undefined}>
      {items.map((task) => (
        <li
          className={css.entry}
          key={task.id}
          data-testid={`today-task-item-${task.id}`}
          data-difficulty={task.difficulty}
          data-done={task.done ? "true" : undefined}
        >
          <div className={styles.line}>
            <Checkbox
              color={daily ? "success" : "primary"}
              data-testid={`today-task-toggle-${task.id}`}
              checked={task.done}
              onChange={() => toggle(task)}
              disabled={pending}
            >
              {task.title}
            </Checkbox>
            {!daily && (
              <span className={css.positive}>+{task.xpReward} XP</span>
            )}
            {showDates && task.date && (
              <p className={`${css.muted} ${styles.date}`}>
                {displayDate(task.date)}
              </p>
            )}
            <details className={styles.options}>
              <summary
                className={styles.menu}
                data-testid={`task-actions-button-${task.id}`}
                aria-label={
                  daily
                    ? `Действия: ${task.title}, +${task.xpReward} XP`
                    : `Действия: ${task.title}`
                }
              >
                {daily && <>+{task.xpReward} XP</>}
                <Icon name="ellipsis" size={daily ? 13 : 18} />
              </summary>
              <div className={styles.tools}>
                <div className={css.actions}>
                  {!habitList && (
                    <Link
                      to={returnLink(
                        `/tasks/${encodeURIComponent(task.id)}`,
                        daily ? "/today" : "/tasks",
                      )}
                      className={css.iconLink}
                      aria-label={`Открыть дело: ${task.title}`}
                    >
                      Открыть
                    </Link>
                  )}
                </div>
                <TaskActions task={task} />
              </div>
            </details>
          </div>
        </li>
      ))}
    </ul>
  );
}
