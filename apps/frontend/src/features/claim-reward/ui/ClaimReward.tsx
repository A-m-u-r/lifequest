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
  const missing = Math.max(0, reward.cost - coins);
  return (
    <>
      <Button
        size="sm"
        data-testid={`reward-claim-button-${reward.id}`}
        disabled={missing > 0 || !reward.affordable}
        onClick={() => setAttempt({ id: crypto.randomUUID(), balance: coins })}
      >
        {missing > 0 ? `Не хватает ${missing} монет` : "Забрать"}
      </Button>
      <ActionDialog
        title="Забрать награду?"
        isOpen={Boolean(attempt)}
        onClose={() => setAttempt(undefined)}
        label="Подтвердить обмен"
        pending={claim.isPending}
        confirm={() => {
          if (attempt)
            claim.mutate(
              { reward, exchangeId: attempt.id },
              {
                onSuccess: ({ coupon }) => {
                  setAttempt(undefined);
                  setCoupon(coupon);
                },
              },
            );
        }}
      >
        <p>
          «{reward.title}» стоит {reward.cost} монет. После обмена останется{" "}
          {(attempt?.balance ?? coins) - reward.cost}.
        </p>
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
