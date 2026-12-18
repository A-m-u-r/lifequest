import { taskReturn, returnLink } from "@/shared/lib/navigation";
import { useNavigate, useSearchParams } from "react-router";
import { TaskForm } from "@/features/task-editor";
import { BackLink, Panel, Screen, ScreenHeading } from "@/shared/ui/screen";

/** Отдельная страница создания дела. */
export default function NewTaskPage() {
  const [params] = useSearchParams();
  const { backTo, backLabel } = taskReturn(params);
  const navigate = useNavigate();
  return (
    <Screen>
      <BackLink to={backTo} label={backLabel} />
      <ScreenHeading title="Новое дело" />
      <Panel>
        <TaskForm
          onSaved={(id) =>
            navigate(returnLink("/tasks/" + encodeURIComponent(id), backTo), {
              replace: true,
            })
          }
        />
      </Panel>
    </Screen>
  );
}
