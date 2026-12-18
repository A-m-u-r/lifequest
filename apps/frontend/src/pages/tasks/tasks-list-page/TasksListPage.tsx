import { TaskIntro } from "@/widgets/task-intro/TaskIntro";
import { useQuery } from "@tanstack/react-query";
import { Icon } from "@repo/ui/atoms/icon";
import { tasksQuery } from "@/entities/task";
import { TaskList } from "@/features/task-editor";
import {
  CompletionModal,
  useToggleTaskDone,
} from "@/features/toggle-task-done";
import { localDate } from "@/shared/lib/calendar";
import { QueryState, SkeletonEntry } from "@/shared/ui/query-state";
import { Screen } from "@/shared/ui/screen";
import css from "./TasksListPage.module.css";

/** Разовые дела. */
export default function TasksListPage() {
  const date = localDate();
  const tasks = useQuery(tasksQuery("quest", date));
  const completion = useToggleTaskDone(date);
  return (
    <Screen>
      <TaskIntro habits={false} />
      <section className={css.card}>
        <header className={css.cardHead}>
          <h2>
            <Icon name="list-checks" size={16} />
            Разовые дела
          </h2>
        </header>
        <QueryState query={tasks} loading={<SkeletonEntry />}>
          {(items) => (
            <TaskList
              items={items}
              showDates
              toggle={completion.toggle}
              pendingIds={completion.pendingIds}
              cardReturnTo="/tasks"
            />
          )}
        </QueryState>
      </section>
      <CompletionModal {...completion} />
    </Screen>
  );
}
