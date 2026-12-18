import { useSearchParams } from "react-router";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { Panel } from "@/shared/ui/screen";

export function PartySkeleton() {
  const [params] = useSearchParams();
  return (
    <Panel>
      <Skeleton width="45%" height={18} />
      <Skeleton width="60%" height={16} />
      <Skeleton height={params.get("tab") === "challenges" ? 120 : 44} />
      <Skeleton height={36} />
      <Skeleton height={40} border="99px" />
    </Panel>
  );
}

export function ChallengesSkeleton({ detail }: { detail: boolean }) {
  return (
    <>
      <Skeleton width="64%" height={42} />
      {Array.from({ length: detail ? 1 : 2 }, (_, i) => (
        <Panel key={i}>
          <Skeleton width="44%" height={20} />
          <Skeleton width="75%" height={22} />
          <Skeleton width="62%" height={18} />
          <Skeleton height={8} />
          {detail && (
            <>
              <Skeleton height={42} />
              <Skeleton height={42} />
            </>
          )}
          <Skeleton height={40} border="99px" />
        </Panel>
      ))}
    </>
  );
}
