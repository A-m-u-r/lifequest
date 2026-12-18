import { useEffect, useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@repo/ui/atoms/button";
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
  initialGoalId,
  initialSphereId,
}: {
  initial?: Task;
  kind?: TaskKind;
  onSaved: (id: string) => void;
  /** Плотная раскладка для модальных окон. */
  compact?: boolean;
  initialGoalId?: string;
  initialSphereId?: string;
}) {
  const form = useForm<TaskInput>({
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
        form.setError("root", { message: errorMessage(error) });
        return;
      }
    }
    try {
      const savedId = await save.mutateAsync({
        ...values,
        title,
        difficulty: estimate?.difficulty ?? values.difficulty,
        xpReward: estimate?.xpReward ?? values.xpReward,
        sphereId: values.sphereId || estimate?.sphereId || undefined,
        goalId: values.kind === "habit" ? values.goalId || null : null,
        date: values.kind === "quest" ? values.date : undefined,
        weekdays: values.kind === "habit" ? values.weekdays : undefined,
      });
      onSaved(savedId);
    } catch (error) {
      form.setError("root", { message: errorMessage(error) });
    }
  };
  return (
    <FormProvider {...form}>
      <form
        data-dirty={form.formState.isDirty}
        className={classNames(css.form, { [css.compact]: compact })}
        noValidate
        onSubmit={form.handleSubmit((values) => submit(values, true))}
      >
        <TaskFields includeTemplates={!initial} />
        {form.formState.isSubmitting && needsEstimate && (
          <p role="status" className={css.hint}>
            ИИ оценивает дело. Это может занять немного времени.
          </p>
        )}
        {form.formState.errors.root && (
          <p role="alert" className={css.error}>
            {form.formState.errors.root.message}
          </p>
        )}
        <Button
          type="submit"
          fullWidth
          isPending={form.formState.isSubmitting}
          data-testid="task-submit"
        >
          {initial ? "Сохранить" : "Добавить"}
        </Button>
        {aiFailed && (
          <Button
            variant="secondary"
            disabled={form.formState.isSubmitting}
            onClick={form.handleSubmit((values) => submit(values, false))}
          >
            {initial
              ? "Сохранить с прежней оценкой"
              : "Добавить с базовой наградой 20 XP"}
          </Button>
        )}
      </form>
    </FormProvider>
  );
}
