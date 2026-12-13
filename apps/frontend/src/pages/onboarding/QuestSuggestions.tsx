import { Block } from "@repo/ui/atoms/block";
import { Checkbox } from "@repo/ui/atoms/checkbox";
import { Chip } from "@repo/ui/atoms/chip";
import { Icon } from "@repo/ui/atoms/icon";
import { difficulties } from "@/entities/task";
import type { Template } from "@/shared/api";
import css from "./Onboarding.module.css";

interface Props {
  quests: Template[];
  selection?: {
    ids: string[];
    toggle: (id: string, checked: boolean) => void;
  };
}

export function QuestSuggestions({ quests, selection }: Props) {
  return (
    <Block radius="xl" className={css.list}>
      <h2>Рекомендуемые первые квесты</h2>
      {quests.map(({ id, title, difficulty }) => (
        <div key={id} className={css.row}>
          {selection ? (
            <Checkbox
              color="success"
              data-testid={`onboarding-quest-toggle-${id}`}
              checked={selection.ids.includes(id)}
              onChange={(checked) => selection.toggle(id, checked)}
            >
              {title}
            </Checkbox>
          ) : (
            <span>{title}</span>
          )}
          <Chip kind="status" tone="success">
            +{difficulties.find((option) => option.id === difficulty)?.xp} XP
          </Chip>
        </div>
      ))}
      {!quests.length && <p>Для выбранных сфер пока нет готовых квестов.</p>}
    </Block>
  );
}

export function RewardExample() {
  return (
    <Block radius="xl" variant="primary" className={css.reward}>
      <Icon name="lq-clapperboard" size={42} />
      <div>
        <p>Пример личной награды</p>
        <strong>
          Вечер кино · 250 <Icon name="lq-coin" size={16} aria-label="монет" />
        </strong>
      </div>
    </Block>
  );
}
