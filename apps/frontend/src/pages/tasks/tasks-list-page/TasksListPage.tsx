import { TaskIntro } from "@/widgets/task-intro/TaskIntro";
import { useQuery } from "@tanstack/react-query";
import { tasksQuery } from "@/entities/task";
import { TaskList } from "@/features/task-editor";
import {
  CompletionModal,
  useToggleTaskDone,
} from "@/features/toggle-task-done";
import { localDate } from "@/shared/lib/calendar";
import { QueryState, SkeletonEntry } from "@/shared/ui/query-state";
import { Panel, Screen } from "@/shared/ui/screen";

/** Разовые дела. */
export default function TasksListPage() {
  const date = localDate();
  const tasks = useQuery(tasksQuery("quest", date));
  const completion = useToggleTaskDone(date);
  return (
    <Screen>
      <TaskIntro habits={false} />
      <Panel>
        <h2>Разовые дела</h2>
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
      </Panel>
      <CompletionModal {...completion} />
    </Screen>
  );
}
