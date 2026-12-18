import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Icon } from "@repo/ui/atoms/icon";
import { tasksQuery } from "@/entities/task";
import { AddTaskButton, TaskList } from "@/features/task-editor";
import {
  CompletionModal,
  useToggleTaskDone,
} from "@/features/toggle-task-done";
import { localDate } from "@/shared/lib/calendar";
import { returnDestination } from "@/shared/lib/navigation";
import { QueryState, SkeletonEntry } from "@/shared/ui/query-state";
import { BackLink, Screen, ScreenHeading, screenCss } from "@/shared/ui/screen";
import css from "./TasksListPage.module.css";

/** Разовые дела. */
export default function TasksListPage() {
  const [params] = useSearchParams();
  const backTo = returnDestination(params, "/today", "/habits");
  const date = localDate();
  const tasks = useQuery(tasksQuery("quest", date));
  const completion = useToggleTaskDone(date);
  const done = tasks.data?.filter(({ done: isDone }) => isDone).length ?? 0;
  return (
    <Screen>
      <div className={screenCss.listIntro}>
        <BackLink
          to={backTo}
          label={backTo === "/habits" ? "Привычки" : "Сегодня"}
        />
        <ScreenHeading
          title="Все дела"
          description="Разовые квесты: засчитываются один раз."
        />
        <AddTaskButton />
      </div>
      <section className={css.card}>
        <header className={css.cardHead}>
          <h2>
            <Icon name="list-checks" size={16} />
            Квесты
          </h2>
          {tasks.data && (
            <span className={css.count}>
              {done} из {tasks.data.length}
            </span>
          )}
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
