import { ChallengesSkeleton, PartySkeleton } from "@/pages/party/PartySkeleton";
import { matchPath } from "react-router";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { workspacePaths as paths } from "@/shared/lib/navigation";
import {
  DetailSkeleton,
  FormSkeleton,
  SettingsSkeleton,
  SkeletonEntry,
  SkeletonRewardCard,
} from "@/shared/ui/query-state";
import { HeroSelectionSkeleton } from "@/pages/onboarding/select-hero-page/HeroCatalogSkeleton";
import { Panel, Screen, ScreenHeading, screenCss } from "@/shared/ui/screen";

export function PageSkeleton({ path }: { path: string }) {
  if (path === paths.heroSelect || path === "/onboarding/select-hero")
    return <HeroSelectionSkeleton changing={path === paths.heroSelect} />;
  if (
    path === paths.subscription ||
    path === paths.pro ||
    path === paths.subscriptionSettings
  )
    return (
      <Screen>
        <Skeleton width={100} height={44} />
        <Skeleton width="60%" height={36} />
        <Panel>
          <Skeleton width="55%" height={24} />
          {[1, 2, 3].map((key) => (
            <Skeleton key={key} height={24} />
          ))}
        </Panel>
        <Panel>
          <Skeleton height={44} />
          <Skeleton width="55%" height={20} />
          <Skeleton height={44} />
        </Panel>
      </Screen>
    );
  if (path === "/terms" || path === "/privacy")
    return (
      <Screen>
        <Skeleton width="65%" height={38} />
        {[1, 2, 3].map((key) => (
          <Skeleton key={key} height={68} />
        ))}
      </Screen>
    );
  const habits = path === paths.habits;
  if (path === paths.tasks || habits)
    return (
      <Screen>
        <div className={screenCss.listIntro}>
          <Skeleton width={44} height={44} border="50%" />
          <ScreenHeading
            title={habits ? "Привычки" : "Все дела"}
            description={
              habits
                ? "Повторяются в выбранные дни — засчитываются каждый раз."
                : "Разовые квесты: засчитываются один раз."
            }
          />
          <Skeleton width={habits ? 180 : 140} height={34} />
        </div>
        <Panel>
          <Skeleton width={120} height={24} />
          <SkeletonEntry habits={habits} />
        </Panel>
      </Screen>
    );
  if (path === paths.rewards)
    return (
      <Screen>
        <div className={screenCss.listIntro}>
          <ScreenHeading
            title="Награды"
            description="Монеты за дела — поощрения для себя."
          />
          <Skeleton width={160} height={34} />
        </div>
        <SkeletonRewardCard label="Загружаем награды…" />
      </Screen>
    );
  if (path === paths.challenges || matchPath(paths.challenge, path))
    return (
      <Screen>
        <Skeleton width={44} height={44} border="50%" />
        <ChallengesSkeleton detail={path !== paths.challenges} />
      </Screen>
    );
  if (path === paths.party)
    return (
      <Screen>
        <Skeleton width={44} height={44} border="50%" />
        <ScreenHeading title="Друзья и челленджи" underline />
        <Skeleton height={46} border="99px" />
        <PartySkeleton />
      </Screen>
    );
  if (path === paths.settings)
    return (
      <Screen>
        <ScreenHeading title="Настройки" />
        <SettingsSkeleton />
      </Screen>
    );
  const goal = matchPath(paths.goal, path);
  const editing = matchPath(paths.editTask, path);
  if (
    path !== paths.newTask &&
    (goal || editing || matchPath(paths.task, path))
  )
    return (
      <Screen>
        <Skeleton width={goal ? 120 : 44} height={44} border="99px" />
        <DetailSkeleton kind={goal ? "goal" : editing ? "edit" : "task"} />
      </Screen>
    );
  return (
    <Screen>
      <Skeleton width={112} height={36} />
      <Skeleton width="60%" height={36} />
      <Panel>
        <FormSkeleton fields={path === paths.newTask ? 3 : 2} />
      </Panel>
    </Screen>
  );
}
