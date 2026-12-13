import { taskReturn } from "@/shared/lib/navigation";
import { useNavigate, useSearchParams } from "react-router";
import { TaskForm } from "@/features/task-editor";
import { IconLink, Panel, Screen, ScreenHeading } from "@/shared/ui/screen";

/** Отдельная страница создания дела. */
export default function NewTaskPage() {
  const [params] = useSearchParams();
  const { backTo, backLabel } = taskReturn(params);
  const navigate = useNavigate();
  return (
    <Screen>
      <IconLink to={backTo} replace icon="arrow-left">
        {backLabel}
      </IconLink>
      <ScreenHeading title="Новое дело" />
      <Panel>
        <TaskForm onSaved={() => navigate(backTo, { replace: true })} />
      </Panel>
    </Screen>
  );
}
