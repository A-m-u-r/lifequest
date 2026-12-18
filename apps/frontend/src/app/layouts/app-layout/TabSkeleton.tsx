import { HeroProfileSkeleton } from "@/entities/hero";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { GoalsIntro } from "@/pages/goals/goals-page/GoalsIntro";
import { TodaySkeleton } from "@/widgets/today-dashboard/TodaySkeleton";
import { SkeletonCard } from "@/shared/ui/query-state";
import { Screen, ScreenHeading } from "@/shared/ui/screen";

export function TabSkeleton({ path }: { path: string }) {
  if (path === "/goals") {
    return (
      <Screen>
        <GoalsIntro>
          <Skeleton width={136} height={34} />
        </GoalsIntro>
        <SkeletonCard label="Загружаем цели…" />
      </Screen>
    );
  }
  if (path === "/hero") {
    return (
      <Screen>
        <ScreenHeading title="Мой герой" />
        <HeroProfileSkeleton />
      </Screen>
    );
  }
  return <TodaySkeleton />;
}
