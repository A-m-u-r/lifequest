import { useQuery } from "@tanstack/react-query";
import { Icon } from "@repo/ui/atoms/icon";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { Link } from "react-router";
import { ActiveHeroPortrait } from "@/entities/hero";
import { rewardsQuery } from "@/entities/reward";
import type { Reward } from "@/entities/reward";
import { walletQuery } from "@/entities/wallet";
import { ClaimReward } from "@/features/claim-reward";
import { AddRewardButton } from "@/features/reward-editor";
import {
  RewardProgressSkeleton,
  QueryState,
  SkeletonRewardCard,
} from "@/shared/ui/query-state";
import { Panel, Screen, ScreenHeading, screenCss } from "@/shared/ui/screen";
import css from "./RewardsShopPage.module.css";

/** Готовые идеи наград: подставляются в форму по одному тапу. */
const rewardIdeas = [
  { icon: "☕", label: "Кофе и десерт", cost: 40 },
  { icon: "🎮", label: "Час видеоигр", cost: 60 },
  { icon: "🎬", label: "Вечер кино", cost: 80 },
] as const;

/** Карточка награды в витрине: иконка, цена, доступность обмена. */
function RewardCard({
  reward,
  coins,
  unavailable,
}: {
  reward: Reward;
  coins: number | undefined;
  unavailable: boolean;
}) {
  const missing = Math.max(0, reward.cost - (coins ?? 0));
  return (
    <Panel testId={`reward-card-${reward.id}`}>
      <div className={css.card}>
        <span className={css.icon} aria-hidden="true">
          {reward.icon}
        </span>
        <div className={css.info}>
          <h2>{reward.title}</h2>
          {reward.description && (
            <p className={css.muted}>{reward.description}</p>
          )}
          <span className={css.price}>
            <Icon name="lq-coin" size={16} />
            {reward.cost} монет
          </span>
        </div>
        <div className={css.side}>
          {unavailable ? (
            <small>Баланс недоступен</small>
          ) : coins !== undefined ? (
            <ClaimReward reward={reward} coins={coins} />
          ) : (
            <Skeleton width={95} height={34} />
          )}
          {missing > 0 && coins !== undefined && (
            <small className={css.hint}>не хватает {missing}</small>
          )}
        </div>
      </div>
    </Panel>
  );
}

/** Магазин наград с балансом, стоимостью и обменом. */
export default function RewardsShopPage() {
  const rewards = useQuery(rewardsQuery);
  const wallet = useQuery(walletQuery);
  const pinned = rewards.data?.find((reward) => reward.pinned);
  return (
    <Screen>
      <div className={screenCss.listIntro}>
        <ScreenHeading
          title="Награды"
          description="Монеты за дела — поощрения для себя."
        />
        <AddRewardButton>
          {rewards.data?.length === 0 ? "Создать первую награду" : undefined}
        </AddRewardButton>
        <Link to="/rewards/history">Мои купоны</Link>
      </div>
      {pinned && (
        <Panel tone="gold" testId="rewards-pinned-progress">
          <h2>Главная награда недели</h2>
          <QueryState query={wallet} loading={<RewardProgressSkeleton />}>
            {({ coins }) => {
              const percent = Math.min(100, (coins / pinned.cost) * 100);
              return (
                <div className={css.pinned}>
                  <span className={css.icon} aria-hidden="true">
                    {pinned.icon}
                  </span>
                  <div className={css.info}>
                    <strong>{pinned.title}</strong>
                    <div className={css.progressRow}>
                      <ProgressBar
                        value={percent}
                        color="warning"
                        aria-label="Прогресс к главной награде"
                      />
                      <b>
                        {coins} / {pinned.cost}
                      </b>
                    </div>
                  </div>
                </div>
              );
            }}
          </QueryState>
        </Panel>
      )}
      <QueryState
        query={rewards}
        loading={<SkeletonRewardCard label="Загружаем награды…" />}
      >
        {(items) =>
          items.length ? (
            items.map((reward) => (
              <RewardCard
                key={reward.id}
                reward={reward}
                unavailable={wallet.isError}
                coins={wallet.isError ? undefined : wallet.data?.coins}
              />
            ))
          ) : (
            <>
              <Panel>
                <div className={css.empty} data-testid="rewards-empty-state">
                  <span className={css.emptyArt} aria-hidden="true">
                    <ActiveHeroPortrait />
                  </span>
                  <h2>Пока нет наград</h2>
                  <p>Выбери, чем хочешь себя порадовать.</p>
                </div>
              </Panel>
              <div className={css.ideasSection}>
                <p className={css.ideasLabel}>Выбери идею для награды:</p>
                <div className={css.ideas}>
                  {rewardIdeas.map(({ icon, label, cost }) => (
                    <AddRewardButton
                      key={label}
                      className={css.ideaChip}
                      initial={{ icon, title: label, cost }}
                    >
                      {icon} {label} · {cost} монет
                    </AddRewardButton>
                  ))}
                </div>
              </div>
            </>
          )
        }
      </QueryState>
      {!pinned && wallet.isError && (
        <QueryState query={wallet} loading={null}>
          {() => null}
        </QueryState>
      )}
    </Screen>
  );
}
