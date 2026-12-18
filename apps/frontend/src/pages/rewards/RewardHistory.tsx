import { useQuery } from "@tanstack/react-query";
import { rewardsService } from "@/shared/api";
import { Screen, ScreenHeading, IconLink, Panel } from "@/shared/ui/screen";
import { QueryState, SkeletonEntry } from "@/shared/ui/query-state";
import { displayDate } from "@/shared/lib/calendar";

export default function RewardHistory() {
  const query = useQuery({
    queryKey: ["rewards", "history"],
    queryFn: rewardsService.history,
  });
  return (
    <Screen>
      <IconLink to="/rewards" icon="arrow-left">
        Награды
      </IconLink>
      <ScreenHeading title="Мои купоны" />
      <QueryState query={query} loading={<SkeletonEntry />}>
        {(coupons) =>
          coupons.length ? (
            coupons.map((c) => (
              <Panel key={c.id}>
                <h2>{c.title}</h2>
                <p>
                  {displayDate(c.date)} · {c.cost} монет
                </p>
                <small style={{ overflowWrap: "anywhere" }}>Купон {c.id}</small>
              </Panel>
            ))
          ) : (
            <p>Здесь появятся полученные награды.</p>
          )
        }
      </QueryState>
    </Screen>
  );
}
