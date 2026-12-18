import { AsyncForm, SubmitButton, submitValue } from "@/shared/ui/async-form";
import { useLiveForm } from "@/shared/lib/use-live-form";
import { useEffect, useRef, useState } from "react";
import { FormProvider } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";

import { classNames } from "@repo/ui/libs/class-names";
import { aiService } from "@/shared/api";
import type { Goal, Task, TaskInput, TaskKind } from "@/shared/api";
import { localDate } from "@/shared/lib/calendar";
import { errorMessage } from "@/shared/lib/mutations";
import { useSaveTask } from "../model/useTaskEditor";
import { TaskFields } from "./fields/TaskFields";
import css from "./TaskForm.module.css";

/** Форма дела или привычки для страницы и модального окна. */
export function TaskForm({
  initial,
  kind = "quest",
  onSaved,
  compact = false,
  todayOnly = false,
  initialGoalId,
  initialSphereId,
}: {
  initial?: Task;
  kind?: TaskKind;
  onSaved: (id: string) => void;
  /** Плотная раскладка для модальных окон. */
  compact?: boolean;
  todayOnly?: boolean;
  initialGoalId?: string;
  initialSphereId?: string;
}) {
  const form = useLiveForm<TaskInput>({
    defaultValues: {
      title: initial?.title ?? "",
      difficulty: initial?.difficulty ?? "easy",
      xpReward: initial?.xpReward,
      kind: initial?.kind ?? kind,
      date: initial?.date ?? localDate(),
      sphereId: initial?.sphereId ?? initialSphereId ?? "",
      goalId: initial?.goalId ?? initialGoalId ?? "",
      weekdays: initial?.weekdays ?? [1, 2, 3, 4, 5, 6, 0],
    },
  });
  const save = useSaveTask(initial?.id);
  const client = useQueryClient();
  const [aiFailed, setAiFailed] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const cached = useRef<{
    key: string;
    value: Awaited<ReturnType<typeof aiService.estimateTask>>;
  } | null>(null);
  const needsEstimate =
    !initial || form.watch("title").trim() !== initial.title.trim();
  const submit = async (values: TaskInput, useAi: boolean) => {
    let estimate;
    const title = values.title.trim();
    if (useAi && (!initial || title !== initial.title.trim())) {
      try {
        setAiFailed(false);
        const controller = new AbortController();
        request.current = controller;
        const goalTitle = client
          .getQueryData<Goal[]>(["goals"])
          ?.find((goal) => goal.id === values.goalId)?.title;
        const key = JSON.stringify([title, values.kind, goalTitle]);
        estimate =
          cached.current?.key === key
            ? cached.current.value
            : await aiService.estimateTask(
                { title, kind: values.kind, goalTitle },
                controller.signal,
              );
        if (controller.signal.aborted) return;
        cached.current = { key, value: estimate };
      } catch (error) {
        if (request.current?.signal.aborted) return;
        setAiFailed(true);
        form.setSubmitError(errorMessage(error));
        return;
      }
    }
    const savedId = await save.mutateAsync({
      ...values,
      title,
      difficulty: estimate?.difficulty ?? values.difficulty,
      xpReward: estimate?.xpReward ?? values.xpReward,
      sphereId: values.sphereId || estimate?.sphereId || undefined,
      goalId: values.kind === "habit" ? values.goalId || null : null,
      date:
        values.kind === "quest"
          ? todayOnly
            ? localDate()
            : values.date
          : undefined,
      weekdays: values.kind === "habit" ? values.weekdays : undefined,
    });
    onSaved(savedId);
  };
  return (
    <FormProvider {...form}>
      <AsyncForm
        ready={form.formState.isValid}
        pending={form.formState.isSubmitting}
        data-dirty={form.formState.isDirty}
        className={classNames(css.form, { [css.compact]: compact })}
        noValidate
        onSubmit={form.submit((values, event) =>
          submit(values, submitValue(event) !== "basic"),
        )}
      >
        <TaskFields todayOnly={todayOnly} includeTemplates={!initial} />
        {form.formState.isSubmitting && !aiFailed && needsEstimate && (
          <p role="status" className={css.hint}>
            ИИ оценивает дело. Это может занять немного времени.
          </p>
        )}
        {form.submitError && (
          <p role="alert" className={css.error}>
            {form.submitError}
          </p>
        )}
        <SubmitButton fullWidth data-testid="task-submit">
          {initial ? "Сохранить" : "Добавить"}
        </SubmitButton>
        {aiFailed && (
          <SubmitButton variant="secondary" value="basic">
            {initial
              ? "Сохранить с прежней оценкой"
              : "Добавить с базовой наградой 20 XP"}
          </SubmitButton>
        )}
      </AsyncForm>
    </FormProvider>
  );
}
