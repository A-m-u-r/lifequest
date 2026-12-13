import { useNavigate } from "react-router";
import { RewardForm } from "@/features/reward-editor";
import { IconLink, Panel, Screen, ScreenHeading } from "@/shared/ui/screen";

/** Страница создания личной награды. */
export default function NewRewardPage() {
  const navigate = useNavigate();
  return (
    <Screen>
      <IconLink to="/rewards" icon="arrow-left">
        К наградам
      </IconLink>
      <ScreenHeading title="Новая награда" />
      <Panel>
        <RewardForm onSaved={() => navigate("/rewards")} />
      </Panel>
    </Screen>
  );
}
