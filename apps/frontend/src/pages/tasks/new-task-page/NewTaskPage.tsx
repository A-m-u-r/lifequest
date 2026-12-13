import { useNavigate } from "react-router";
import { TaskForm } from "@/features/task-editor";
import { IconLink, Panel, Screen, ScreenHeading } from "@/shared/ui/screen";

/** Отдельная страница создания дела. */
export default function NewTaskPage() {
  const navigate = useNavigate();
  return (
    <Screen>
      <IconLink to="/tasks" icon="arrow-left">
        Все дела
      </IconLink>
      <ScreenHeading title="Новое дело" />
      <Panel>
        <TaskForm onSaved={() => navigate("/tasks")} />
      </Panel>
    </Screen>
  );
}
