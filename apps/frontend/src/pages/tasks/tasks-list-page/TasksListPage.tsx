import { useQuery } from "@tanstack/react-query";
import { tasksQuery } from "@/entities/task";
import { AddTaskButton, TaskList } from "@/features/task-editor";
import {
  CompletionModal,
  useToggleTaskDone,
} from "@/features/toggle-task-done";
import { localDate } from "@/shared/lib/calendar";
import { QueryState, SkeletonList } from "@/shared/ui/query-state";
import { IconLink, Panel, Screen, ScreenHeading } from "@/shared/ui/screen";

/** Разовые дела с переходом к привычкам. */
export default function TasksListPage() {
  const date = localDate();
  const tasks = useQuery(tasksQuery("quest", date));
  const completion = useToggleTaskDone(date);
  return (
    <Screen>
      <ScreenHeading title="Все дела" action={<AddTaskButton />} />
      <Panel>
        <QueryState query={tasks} loading={<SkeletonList />}>
          {(items) => (
            <TaskList
              items={items}
              showDates
              toggle={completion.toggle}
              pending={completion.pending}
            />
          )}
        </QueryState>
      </Panel>
      <IconLink to="/habits" icon="repeat">
        Привычки
      </IconLink>
      <CompletionModal {...completion} />
    </Screen>
  );
}
