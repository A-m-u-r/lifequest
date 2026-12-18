import { AsyncForm, SubmitButton } from "@/shared/ui/async-form";
import { useLiveForm } from "@/shared/lib/use-live-form";

import { Button } from "@repo/ui/atoms/button";
import { Input } from "@repo/ui/atoms/input";
import { Modal } from "@repo/ui/organisms/modal";
import { useDisclosure } from "@repo/ui/hooks/use-disclosure";
import type { Goal } from "@/shared/api";

import { Panel, screenCss } from "@/shared/ui/screen";
import { useEditGoal } from "../model/useGoals";
import css from "./GoalReward.module.css";

/** Необязательное личное поощрение, связанное с целью. */
export function GoalReward({ goal }: { goal: Goal }) {
  const dialog = useDisclosure();
  const edit = useEditGoal();
  const form = useLiveForm<{ reward: string }>({
    defaultValues: { reward: goal.grandReward ?? "" },
  });
  const open = () => {
    form.setSubmitError("");
    form.reset({ reward: goal.grandReward ?? "" });
    dialog.onOpen();
  };
  const close = () => {
    if (!edit.isPending) dialog.onClose();
  };
  return (
    <>
      <Panel tone={goal.grandReward ? "gold" : undefined}>
        <div className={css.header}>
          <h2>Личная награда</h2>
          <Button size="sm" variant="secondary" onClick={open}>
            {goal.grandReward ? "Изменить награду" : "Добавить награду"}
          </Button>
        </div>
        {goal.grandReward ? (
          <>
            <p className={css.reward}>{goal.grandReward}</p>
            <p className={screenCss.muted}>
              {goal.progress === 100
                ? "Цель достигнута — время порадовать себя."
                : "Ты сможешь порадовать себя, когда достигнешь цели."}
            </p>
          </>
        ) : (
          <p className={screenCss.muted}>
            Необязательно: добавь то, чем порадуешь себя после достижения цели.
          </p>
        )}
      </Panel>
      <Modal title="Личная награда" isOpen={dialog.isOpen} onClose={close}>
        <Modal.Body>
          <AsyncForm
            ready={form.watch("reward").trim() !== (goal.grandReward ?? "")}
            pending={form.formState.isSubmitting}
            data-dirty={form.formState.isDirty}
            className={css.form}
            onSubmit={form.submit(async ({ reward }) => {
              await edit.mutateAsync({
                id: goal.id,
                payload: {
                  title: goal.title,
                  deadline: goal.deadline,
                  sphereId: goal.sphereId,
                  grandReward: reward.trim() || undefined,
                },
              });
              dialog.onClose();
            })}
          >
            <Input
              label="Чем ты себя порадуешь?"
              placeholder="Например, поездка за город"
              maxLength={120}
              fullWidth
              {...form.register("reward")}
            />
            <p className={screenCss.muted}>
              Награда не связана с монетами.
              {goal.grandReward && " Оставь поле пустым, чтобы её убрать."}
            </p>
            {form.submitError && (
              <p role="alert" className={screenCss.error}>
                {form.submitError}
              </p>
            )}
            <SubmitButton>Сохранить</SubmitButton>
          </AsyncForm>
        </Modal.Body>
      </Modal>
    </>
  );
}
