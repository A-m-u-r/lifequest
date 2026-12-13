import { useQuery } from "@tanstack/react-query";
import { EmptyState } from "@repo/ui/molecules/empty-state";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import { rewardsQuery } from "@/entities/reward";
import { walletQuery } from "@/entities/wallet";
import { ClaimReward } from "@/features/claim-reward";
import { QueryState, SkeletonList } from "@/shared/ui/query-state";
import {
  IconLink,
  Panel,
  Screen,
  ScreenHeading,
  screenCss as css,
} from "@/shared/ui/screen";

/** Магазин наград с балансом, стоимостью и обменом. */
export default function RewardsShopPage() {
  const rewards = useQuery(rewardsQuery);
  const wallet = useQuery(walletQuery);
  const pinned = rewards.data?.find((reward) => reward.pinned);
  return (
    <Screen>
      <ScreenHeading
        title="Награды"
        action={
          <IconLink to="/rewards/new" icon="plus">
            Новая награда
          </IconLink>
        }
      />
      {pinned && (
        <Panel tone="gold" testId="rewards-pinned-progress">
          <h2>Главная награда недели</h2>
          <QueryState query={wallet}>
            {({ coins }) => (
              <>
                <div className={css.row}>
                  <strong>
                    {pinned.icon} {pinned.title}
                  </strong>
                  <span>
                    {coins} / {pinned.cost}
                  </span>
                </div>
                <ProgressBar
                  value={(coins / pinned.cost) * 100}
                  color="warning"
                  aria-label="Прогресс к главной награде"
                />
              </>
            )}
          </QueryState>
        </Panel>
      )}
      <QueryState
        query={rewards}
        loading={<SkeletonList label="Загружаем награды…" />}
      >
        {(items) =>
          items.length ? (
            items.map((reward) => (
              <Panel key={reward.id} testId={`reward-card-${reward.id}`}>
                <div className={css.row}>
                  <div>
                    <h2>
                      {reward.icon} {reward.title}
                    </h2>
                    <p className={css.muted}>{reward.cost} монет</p>
                  </div>
                  {wallet.data && (
                    <ClaimReward reward={reward} coins={wallet.data.coins} />
                  )}
                </div>
                {reward.description && <p>{reward.description}</p>}
              </Panel>
            ))
          ) : (
            <Panel>
              <EmptyState
                data-testid="rewards-empty-state"
                icon="gift"
                title="Пока нет наград"
                text="Выбери, чем хочешь себя порадовать."
              />
            </Panel>
          )
        }
      </QueryState>
      {!pinned && (wallet.isError || wallet.isPending) && (
        <QueryState query={wallet}>{() => null}</QueryState>
      )}
    </Screen>
  );
}
