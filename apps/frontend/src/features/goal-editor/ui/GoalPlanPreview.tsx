import { useState } from "react";
import { Button } from "@repo/ui/atoms/button";
import { Checkbox } from "@repo/ui/atoms/checkbox";
import type { AiFrequency, AiGoalPlan } from "@/shared/api";
import css from "./GoalPlanPreview.module.css";

const frequency: Record<AiFrequency, string> = {
  daily: "Каждый день",
  weekdays: "По будням",
  three_per_week: "Пн, ср, пт",
  weekly: "Раз в неделю, в понедельник",
};

export function GoalPlanPreview({
  plan,
  onConfirm,
  onBack,
  pending,
  submitLabel,
  allowEmpty = false,
  error,
}: {
  plan: AiGoalPlan;
  onConfirm: (selected: AiGoalPlan) => void;
  onBack: () => void;
  pending: boolean;
  submitLabel: string;
  allowEmpty?: boolean;
  error?: string;
}) {
  const [steps, setSteps] = useState(() => plan.steps.map(() => true));
  const [habits, setHabits] = useState(() => plan.habits.map(() => true));
  const selected: AiGoalPlan = {
    ...plan,
    steps: plan.steps.filter((_, index) => steps[index]),
    habits: plan.habits.filter((_, index) => habits[index]),
  };
  return (
    <div data-dirty="true" className={css.preview}>
      <p className={css.intro}>
        Проверь предложения ИИ и сними отметки с того, что не подходит.
        Расписание действий можно изменить позже.
      </p>
      <fieldset disabled={pending} className={css.group}>
        <legend>Этапы цели</legend>
        <p>Разовые результаты. По ним считается прогресс цели.</p>
        {plan.steps.map((item, index) => (
          <div className={css.item} key={`${item.title}-${index}`}>
            <Checkbox
              checked={steps[index]}
              onChange={(checked) =>
                setSteps((values) =>
                  values.map((value, i) => (i === index ? checked : value)),
                )
              }
            >
              {item.title}
            </Checkbox>
            <small>+{item.xpReward} XP за завершение</small>
          </div>
        ))}
      </fieldset>
      {plan.habits.length > 0 && (
        <fieldset disabled={pending} className={css.group}>
          <legend>Повторяющиеся действия</legend>
          <p>Помогают двигаться к цели и появляются в плане по расписанию.</p>
          {plan.habits.map((item, index) => (
            <div className={css.item} key={`${item.title}-${index}`}>
              <Checkbox
                checked={habits[index]}
                onChange={(checked) =>
                  setHabits((values) =>
                    values.map((value, i) => (i === index ? checked : value)),
                  )
                }
              >
                {item.title}
              </Checkbox>
              <small>
                {frequency[item.frequency]} · +{item.xpReward} XP
              </small>
            </div>
          ))}
        </fieldset>
      )}
      {error && <p role="alert">{error}</p>}
      <div className={css.actions}>
        <Button
          onClick={() => onConfirm(selected)}
          isPending={pending}
          disabled={
            !allowEmpty && !selected.steps.length && !selected.habits.length
          }
        >
          {submitLabel}
        </Button>
        <Button variant="secondary" onClick={onBack} disabled={pending}>
          Назад
        </Button>
      </div>
    </div>
  );
}
