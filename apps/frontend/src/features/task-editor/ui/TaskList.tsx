import { Link } from "react-router";
import type { ReactNode } from "react";
import { Icon } from "@repo/ui/atoms/icon";
import { Checkbox } from "@repo/ui/atoms/checkbox";
import { Chip } from "@repo/ui/atoms/chip";
import { EmptyState } from "@repo/ui/molecules/empty-state";
import type { Task } from "@/shared/api";
import { displayDate } from "@/shared/lib/calendar";
import { returnLink } from "@/shared/lib/navigation";
import styles from "./TaskList.module.css";

/** Тон чипа награды по сложности дела. */
const DIFFICULTY_TONE: Record<
  Task["difficulty"],
  "primary" | "warning" | "error"
> = {
  easy: "primary",
  medium: "warning",
  hard: "error",
};

interface Props {
  items: Task[];
  /** Отметка выполнения; без неё строка целиком ведёт на карточку дела. */
  toggle?: (task: Task) => void;
  pendingIds?: readonly string[];
  /** Превью в ежедневном дашборде: компактные строки без даты и стрелки. */
  daily?: boolean;
  /** Полный список: показывать дату и вести на карточку в контексте списка. */
  showDates?: boolean;
  /** Куда вести строку, когда отметка выполняется чекбоксом. */
  cardReturnTo?: string;
  emptyTestId?: string;
  emptyTitle?: string;
  emptyText?: string;
  emptyAction?: ReactNode;
}

/** Список дел: чекбокс или переход, награда, дата. */
export default function TaskList({
  items,
  toggle,
  pendingIds,
  daily,
  showDates,
  cardReturnTo = "/today",
  emptyTestId = "tasks-empty-state",
  emptyTitle = "Пока нет дел",
  emptyText = "Добавь квест или выбери готовый шаблон.",
  emptyAction,
}: Props) {
  if (!items.length)
    return (
      <EmptyState
        data-testid={emptyTestId}
        title={emptyTitle}
        icon="list-checks"
        text={emptyText}
        action={emptyAction}
        compact={daily}
      />
    );
  return (
    <ul className={daily ? styles.daily : styles.list}>
      {items.map((task) => {
        const detail = returnLink(
          `/tasks/${encodeURIComponent(task.id)}`,
          cardReturnTo,
        );
        return (
          <li
            className={styles.row}
            key={task.id}
            data-testid={`today-task-item-${task.id}`}
            data-difficulty={task.difficulty}
            data-done={task.done ? "true" : undefined}
            data-toggle={Boolean(toggle)}
          >
            {toggle ? (
              <Checkbox
                color={task.done ? "success" : "primary"}
                className={styles.check}
                data-testid={`today-task-toggle-${task.id}`}
                checked={task.done}
                onChange={() => toggle(task)}
                isPending={pendingIds?.includes(task.id)}
                aria-label={task.title}
              />
            ) : null}
            <Link className={styles.body} to={detail}>
              <span className={styles.title}>{task.title}</span>
              <span className={styles.meta}>
                {daily && task.kind === "habit" && (
                  <span className={styles.kind}>Привычка</span>
                )}
                <Chip
                  kind="status"
                  tone={DIFFICULTY_TONE[task.difficulty]}
                  data-testid={`task-xp-${task.id}`}
                >
                  +{task.xpReward} XP
                </Chip>
                {showDates && task.date && (
                  <span className={styles.date}>
                    до {displayDate(task.date)}
                  </span>
                )}
              </span>
            </Link>
            {!toggle && (
              <span className={styles.chevron} aria-hidden="true">
                <Icon name="chevron-right" size={18} />
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
