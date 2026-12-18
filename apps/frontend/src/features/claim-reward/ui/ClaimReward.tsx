import { isAxiosError } from "axios";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "@/entities/auth";
import { rewardsService } from "@/shared/api";
import { useState } from "react";
import { Button } from "@repo/ui/atoms/button";
import { Modal } from "@repo/ui/organisms/modal";
import type { Exchange, Reward } from "@/shared/api";
import { ActionDialog } from "@/shared/ui/action-dialog";
import { IconLink, screenCss as css } from "@/shared/ui/screen";
import { useClaimReward } from "../model/useClaimReward";

/** Подтверждение списания и купон после обмена. */
export function ClaimReward({
  reward,
  coins,
}: {
  reward: Reward;
  coins: number;
}) {
  const [attempt, setAttempt] = useState<{ id: string; balance: number }>();
  const [coupon, setCoupon] = useState<Exchange>();
  const claim = useClaimReward();
  const user = useSession().data;
  const key = user
    ? "lifequest.exchange." + user.id + "." + reward.id
    : undefined;
  const [pending, setPending] = useState<string>();
  const unresolved =
    pending ||
    (() => {
      try {
        return key && localStorage.getItem(key);
      } catch {
        return undefined;
      }
    })();
  const history = useQuery({
    queryKey: ["rewards", "history"],
    queryFn: rewardsService.history,
    enabled: Boolean(unresolved) && !claim.isPending,
  });
  const recovered = history.data?.find((c) => c.id === unresolved);
  function resolve(id = unresolved) {
    try {
      if (key && localStorage.getItem(key) === id) localStorage.removeItem(key);
    } catch {
      /* Недоступно в приватном режиме */
    }
    setPending(undefined);
  }
  const missing = Math.max(0, reward.cost - coins);
  return (
    <>
      <Button
        size="sm"
        data-testid={`reward-claim-button-${reward.id}`}
        disabled={
          !key ||
          claim.isPending ||
          (!unresolved && (missing > 0 || !reward.affordable))
        }
        onClick={() => {
          if (recovered) {
            setCoupon(recovered);
            resolve();
            return;
          }
          setAttempt({ id: unresolved || crypto.randomUUID(), balance: coins });
        }}
      >
        {recovered
          ? "Показать купон"
          : unresolved
            ? "Проверить обмен"
            : missing > 0
              ? `Не хватает ${missing} монет`
              : "Забрать"}
      </Button>
      <ActionDialog
        title={unresolved ? "Проверить обмен?" : "Забрать награду?"}
        isOpen={Boolean(attempt)}
        onClose={() => setAttempt(undefined)}
        label="Подтвердить обмен"
        pending={claim.isPending}
        confirm={() => {
          if (attempt && key) {
            try {
              localStorage.setItem(key, attempt.id);
            } catch {
              /* Ключ остаётся в состоянии формы */
            }
            setPending(attempt.id);
            claim.mutate(
              { reward, exchangeId: attempt.id },
              {
                onError: (error) => {
                  if (
                    isAxiosError(error) &&
                    [400, 404, 409, 422].includes(error.response?.status ?? 0)
                  ) {
                    resolve(attempt.id);
                    setAttempt(undefined);
                  }
                },
                onSuccess: ({ coupon }) => {
                  resolve(attempt.id);
                  setAttempt(undefined);
                  setCoupon(coupon);
                },
              },
            );
          }
        }}
      >
        {unresolved ? (
          <p>
            Повторим тот же запрос за «{reward.title}» на {reward.cost} монет.
            Если обмен уже состоялся, получишь тот же купон без нового списания.
          </p>
        ) : (
          <p>
            «{reward.title}» стоит {reward.cost} монет. После обмена останется{" "}
            {(attempt?.balance ?? coins) - reward.cost}.
          </p>
        )}
      </ActionDialog>
      <Modal
        title="Награда получена"
        data-testid="reward-coupon"
        isOpen={Boolean(coupon)}
        onClose={() => setCoupon(undefined)}
      >
        <Modal.Body>
          <p>
            {coupon?.title} · списано {coupon?.cost} монет.
          </p>
        </Modal.Body>
        <Modal.Footer>
          <div className={css.actions}>
            <Button variant="secondary" onClick={() => setCoupon(undefined)}>
              Остаться в магазине
            </Button>
            <IconLink to="/today" icon="calendar-days">
              Сегодня
            </IconLink>
          </div>
        </Modal.Footer>
      </Modal>
    </>
  );
}
