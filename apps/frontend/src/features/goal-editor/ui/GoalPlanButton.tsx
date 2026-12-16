import { useEffect, useRef, useState } from "react";
import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { Modal } from "@repo/ui/organisms/modal";
import { useDisclosure } from "@repo/ui/hooks/use-disclosure";
import { aiService } from "@/shared/api";
import type { AiGoalPlan, AiSphere, Goal } from "@/shared/api";
import { errorMessage } from "@/shared/lib/mutations";
import { screenCss as css } from "@/shared/ui/screen";
import { useAddGoalPlan } from "../model/useGoals";
import { GoalPlanPreview } from "./GoalPlanPreview";

const knownSpheres = new Set([
  "health",
  "study",
  "work",
  "finance",
  "rest",
  "growth",
]);

export function GoalPlanButton({
  goal,
  existingHabits = [],
}: {
  goal: Goal;
  existingHabits?: string[];
}) {
  const dialog = useDisclosure();
  const add = useAddGoalPlan(goal.id);
  const [plan, setPlan] = useState<AiGoalPlan>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const generate = async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setError("");
    setPlan(undefined);
    setLoading(true);
    try {
      const result = await aiService.planGoal(
        {
          title: goal.title,
          deadline: goal.deadline,
          sphereId: knownSpheres.has(goal.sphereId)
            ? (goal.sphereId as AiSphere)
            : undefined,
          existingSteps: goal.steps.slice(0, 30).map((step) => step.title),
          existingHabits: existingHabits.slice(0, 30),
        },
        controller.signal,
      );
      if (!controller.signal.aborted) setPlan(result);
    } catch (reason) {
      if (!controller.signal.aborted) setError(errorMessage(reason));
    } finally {
      if (request.current === controller) setLoading(false);
    }
  };
  const open = () => {
    dialog.onOpen();
    void generate();
  };
  const close = () => {
    if (!add.isPending) {
      request.current?.abort();
      setLoading(false);
      dialog.onClose();
    }
  };
  return (
    <>
      <Button size="sm" onClick={open}>
        <Icon name="sparkles" /> Составить план с ИИ
      </Button>
      <Modal
        title="План достижения цели"
        sub={goal.title}
        isOpen={dialog.isOpen}
        onClose={close}
      >
        <Modal.Body>
          {loading && (
            <p role="status">
              ИИ составляет план. Это может занять около минуты.
            </p>
          )}
          {error && (
            <div className={css.form}>
              <p role="alert" className={css.error}>
                {error}
              </p>
              <Button onClick={() => void generate()}>
                Попробовать ещё раз
              </Button>
            </div>
          )}
          {plan && !loading && (
            <>
              {goal.progress === 100 && plan.steps.length > 0 && (
                <p className={css.muted}>
                  Новые этапы снова откроют цель, а бонус за её завершение будет
                  пересчитан.
                </p>
              )}
              <GoalPlanPreview
                plan={plan}
                pending={add.isPending}
                submitLabel="Добавить в цель"
                onBack={close}
                onConfirm={(selected) =>
                  add.mutate(selected, { onSuccess: close })
                }
              />
            </>
          )}
        </Modal.Body>
      </Modal>
    </>
  );
}
