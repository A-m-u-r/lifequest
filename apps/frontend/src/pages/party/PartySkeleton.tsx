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
