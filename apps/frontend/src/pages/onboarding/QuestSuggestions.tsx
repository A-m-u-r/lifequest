import { Block } from "@repo/ui/atoms/block";
import { Icon } from "@repo/ui/atoms/icon";
import css from "./Onboarding.module.css";

export function RewardExample() {
  return (
    <Block radius="xl" variant="primary" className={css.reward}>
      <Icon name="lq-clapperboard" size={42} />
      <div>
        <p>Твоя первая цель-награда</p>
        <strong>
          Вечер кино · 250 <Icon name="lq-coin" size={16} aria-label="монет" />
        </strong>
      </div>
    </Block>
  );
}