import { useNavigate } from "react-router";
import { GoalForm } from "@/features/goal-editor";
import { IconLink, Panel, Screen, ScreenHeading } from "@/shared/ui/screen";

/** Отдельная страница создания цели. */
export default function NewGoalPage() {
  const navigate = useNavigate();
  return (
    <Screen>
      <IconLink to="/goals" icon="arrow-left">
        Все цели
      </IconLink>
      <ScreenHeading title="Новая босс-цель" />
      <Panel>
        <GoalForm
          onSaved={(id) => navigate(`/goals/${encodeURIComponent(id)}`)}
        />
      </Panel>
    </Screen>
  );
}
