import { AsyncForm, SubmitButton, submitValue } from "@/shared/ui/async-form";
import { useLiveForm } from "@/shared/lib/use-live-form";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Select } from "@repo/ui/atoms/select";
import { HelpTip } from "@repo/ui/molecules/help-tip";

import { Button } from "@repo/ui/atoms/button";
import { Input } from "@repo/ui/atoms/input";
import { Icon } from "@repo/ui/atoms/icon";
import { Modal } from "@repo/ui/organisms/modal";
import { useDisclosure } from "@repo/ui/hooks/use-disclosure";
import { spheresQuery } from "@/entities/catalog";
import { aiService } from "@/shared/api";
import type { AiGoalPlan, Goal, GoalInput } from "@/shared/api";
import { localDate } from "@/shared/lib/calendar";
import { errorMessage } from "@/shared/lib/mutations";
import { FieldSkeleton, QueryState } from "@/shared/ui/query-state";
import { screenCss as css } from "@/shared/ui/screen";
import {
  useAddStep,
  useCreateGoal,
  useCreateGoalWithPlan,
  useEditGoal,
} from "../model/useGoals";
import { GoalPlanPreview } from "./GoalPlanPreview";
import styles from "./GoalForm.module.css";

/**
 * Сфера — направление жизни, к которому относится цель.
 */
const sphereTip: ReactNode = (
  <>
    Сфера — направление жизни (учёба, здоровье, финансы). Цели группируются по
    сферам, чтобы видеть, куда уходит время и силы.
  </>
);

/**
 * Босс-цель — большая долгая история, разложенная на шаги.
 */
const bossGoalTip: ReactNode = (
  <>
    Цель можно разбить на шаги и дополнить регулярными делами. За выполнение
    шагов герой получает опыт и монеты.
  </>
);

/**
 * Личная награда — необязательное поощрение после достижения цели.
 */
const grandRewardTip: ReactNode = (
  <>
    Личная награда — то, чем ты сам себя порадуешь после достижения цели.
    Например, поездка за город или поход в кино.
  </>
);

/** Создание босс-цели со сферой, сроком и гранд-наградой. */
export function GoalForm({
  onSaved,
  initial,
}: {
  onSaved: (id: string) => void;
  initial?: Goal;
}) {
  const form = useLiveForm<GoalInput>({
    defaultValues: {
      title: initial?.title ?? "",
      deadline: initial?.deadline ?? "",
      sphereId: initial?.sphereId ?? "",
      grandReward: initial?.grandReward ?? "",
    },
  });
  const spheres = useQuery(spheresQuery);
  const create = useCreateGoal();
  const createWithPlan = useCreateGoalWithPlan();
  const edit = useEditGoal();
  const [draft, setDraft] = useState<{
    title: string;
    deadline?: string;
    grandReward?: string;
    plan: AiGoalPlan;
  }>();
  const [manual, setManual] = useState(false);
  const [aiFailed, setAiFailed] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const errors = form.formState.errors;
  const sphereId = form.watch("sphereId");
  if (draft)
    return (
      <GoalPlanPreview
        plan={draft.plan}
        error={form.submitError}
        pending={createWithPlan.isPending}
        submitLabel="Создать цель"
        allowEmpty
        onBack={() => setDraft(undefined)}
        onConfirm={async (plan) => {
          form.setSubmitError("");
          try {
            const goal = await createWithPlan.mutateAsync({
              title: draft.title,
              deadline: draft.deadline,
              grandReward: draft.grandReward,
              sphereId: plan.sphereId,
              plan,
            });
            onSaved(goal.id);
          } catch (error) {
            form.setSubmitError(errorMessage(error));
          }
        }}
      />
    );
  return (
    <AsyncForm
      ready={
        form.formState.isValid &&
        (!(initial || manual) || !!spheres.data?.some((s) => s.id === sphereId))
      }
      pending={form.formState.isSubmitting}
      data-dirty={form.formState.isDirty}
      className={styles.form}
      data-testid="goal-form"
      noValidate
      onSubmit={form.submit(async (values) => {
        try {
          const payload = {
            ...values,
            title: values.title.trim(),
            deadline: values.deadline || undefined,
            grandReward: values.grandReward?.trim() || undefined,
          };
          if (initial) {
            const goal = await edit.mutateAsync({ id: initial.id, payload });
            onSaved(goal.id);
          } else if (manual) {
            const goal = await create.mutateAsync(payload);
            onSaved(goal.id);
          } else {
            const controller = new AbortController();
            request.current = controller;
            const plan = await aiService.planGoal(
              { title: payload.title, deadline: payload.deadline },
              controller.signal,
            );
            if (controller.signal.aborted) return;
            setDraft({
              title: payload.title,
              deadline: payload.deadline,
              grandReward: payload.grandReward,
              plan,
            });
          }
        } catch (error) {
          if (request.current?.signal.aborted) return;
          if (!initial && !manual) setAiFailed(true);
          form.setSubmitError(errorMessage(error));
        }
      })}
    >
      <Input
        label="Название цели"
        placeholder="Выучить Python за 3 месяца"
        fullWidth
        required
        maxLength={120}
        state={errors.title ? "error" : "default"}
        errorMessage={errors.title?.message}
        {...form.register("title", {
          validate: (value) => Boolean(value.trim()) || "Введите название.",
        })}
      />
      <Input
        label="Срок (необязательно)"
        type="date"
        fullWidth
        min={
          initial?.deadline && initial.deadline < localDate()
            ? initial.deadline
            : localDate()
        }
        state={errors.deadline ? "error" : "default"}
        errorMessage={errors.deadline?.message}
        {...form.register("deadline", {
          validate: (value) =>
            !value ||
            value === initial?.deadline ||
            value >= localDate() ||
            "Выберите сегодня или более позднюю дату.",
        })}
      />
      {(initial || manual) && (
        <QueryState query={spheres} loading={<FieldSkeleton />}>
          {(items) => (
            <Select
              label="Сфера жизни"
              required
              state={errors.sphereId ? "error" : "default"}
              errorMessage={errors.sphereId?.message}
              {...form.register("sphereId", {
                validate: (value) =>
                  items.some(({ id }) => id === value) || "Выберите сферу.",
              })}
            >
              <option value="">Выберите сферу</option>
              {items.map(({ id, name }) => (
                <option value={id} key={id}>
                  {name}
                </option>
              ))}
            </Select>
          )}
        </QueryState>
      )}
      {initial && (
        <p className={css.muted}>
          При смене сферы опыт за шаги и завершение цели перейдёт в новую сферу.
          Сферы привязанных привычек не изменятся.
        </p>
      )}
      <Input
        label="Личная награда за достижение цели (необязательно)"
        placeholder="Например, поездка за город"
        fullWidth
        maxLength={120}
        {...form.register("grandReward")}
      />
      {(initial || manual) && (
        <p className={styles.hint}>
          <HelpTip
            title="Как это работает"
            steps={[
              { text: bossGoalTip },
              { text: sphereTip },
              { text: grandRewardTip },
            ]}
          />
          Как работают цели и сферы
        </p>
      )}
      {!initial && !manual && (
        <p className={css.muted}>
          ИИ предложит этапы и, если уместно, повторяющиеся действия. Перед
          созданием цели ты сможешь проверить план.
        </p>
      )}
      {form.formState.isSubmitting && !initial && !manual && (
        <p role="status" className={css.muted}>
          ИИ составляет план. Это может занять около минуты.
        </p>
      )}
      {form.submitError && (
        <p role="alert" className={css.error}>
          {form.submitError}
        </p>
      )}
      <SubmitButton>
        {initial
          ? "Сохранить изменения"
          : manual
            ? "Создать без плана"
            : "Составить план"}
      </SubmitButton>
      {!initial && !manual && aiFailed && (
        <Button
          variant="secondary"
          onClick={() => {
            setManual(true);
            form.setSubmitError("");
          }}
        >
          Создать без ИИ
        </Button>
      )}
    </AsyncForm>
  );
}

/** Добавляет отдельный шаг цели. */
export function AddGoalStepButton({
  id,
  goalTitle,
}: {
  id: string;
  goalTitle: string;
}) {
  const dialog = useDisclosure();
  const form = useLiveForm<{ title: string }>({
    defaultValues: { title: "" },
  });
  const add = useAddStep(id);
  const [aiFailed, setAiFailed] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const errors = form.formState.errors;
  const close = () => {
    if (!add.isPending && !form.formState.isSubmitting) {
      dialog.onClose();
    }
  };
  const submit = async (values: { title: string }, useAi: boolean) => {
    const title = values.title.trim();
    let xpReward = 30;
    if (useAi) {
      try {
        setAiFailed(false);
        const controller = new AbortController();
        request.current = controller;
        xpReward = (
          await aiService.estimateTask(
            { title, kind: "quest", goalTitle },
            controller.signal,
          )
        ).xpReward;
        if (controller.signal.aborted) return;
      } catch (error) {
        if (request.current?.signal.aborted) return;
        setAiFailed(true);
        form.setSubmitError(errorMessage(error));
        return;
      }
    }
    await add.mutateAsync({ title, xpReward });
    dialog.onClose();
  };
  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          form.reset();
          form.setSubmitError("");
          setAiFailed(false);
          dialog.onOpen();
        }}
        data-testid="goal-step-add-button"
      >
        <Icon name="plus" />
        Добавить свой этап
      </Button>
      <Modal title="Новый этап" isOpen={dialog.isOpen} onClose={close}>
        <Modal.Body>
          <AsyncForm
            ready={form.formState.isValid}
            pending={form.formState.isSubmitting}
            data-dirty={form.formState.isDirty}
            className={css.form}
            noValidate
            onSubmit={form.submit((values, event) =>
              submit(values, submitValue(event) !== "basic"),
            )}
          >
            <Input
              label="Что должно быть сделано?"
              required
              fullWidth
              maxLength={120}
              state={errors.title ? "error" : "default"}
              errorMessage={errors.title?.message}
              {...form.register("title", {
                validate: (value) =>
                  Boolean(value.trim()) || "Введите название.",
              })}
            />
            <p className={css.muted}>ИИ оценит опыт за этот этап.</p>
            {form.formState.isSubmitting && !aiFailed && (
              <p role="status" className={css.muted}>
                ИИ оценивает этап…
              </p>
            )}
            {form.submitError && (
              <p role="alert" className={css.error}>
                {form.submitError}
              </p>
            )}
            <SubmitButton>Добавить</SubmitButton>
            {aiFailed && (
              <SubmitButton variant="secondary" value="basic">
                Добавить с базовой наградой 30 XP
              </SubmitButton>
            )}
          </AsyncForm>
        </Modal.Body>
      </Modal>
    </>
  );
}
