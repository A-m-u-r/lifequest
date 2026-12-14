import { FormProvider, useForm } from "react-hook-form";
import { Button } from "@repo/ui/atoms/button";
import { classNames } from "@repo/ui/libs/class-names";
import type { Task, TaskInput, TaskKind } from "@/shared/api";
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
}: {
  initial?: Task;
  kind?: TaskKind;
  onSaved: () => void;
  /** Плотная раскладка для модальных окон. */
  compact?: boolean;
}) {
  const form = useForm<TaskInput>({
    defaultValues: {
      title: initial?.title ?? "",
      difficulty: initial?.difficulty ?? "easy",
      kind: initial?.kind ?? kind,
      date: initial?.date ?? localDate(),
      sphereId: initial?.sphereId ?? "",
      weekdays: initial?.weekdays ?? [],
    },
  });
  const save = useSaveTask(initial?.id);
  return (
    <FormProvider {...form}>
      <form
        className={classNames(css.form, { [css.compact]: compact })}
        noValidate
        onSubmit={form.handleSubmit(async (values) => {
          try {
            await save.mutateAsync({
              ...values,
              title: values.title.trim(),
              sphereId: values.sphereId || undefined,
              date: values.kind === "quest" ? values.date : undefined,
              weekdays: values.kind === "habit" ? values.weekdays : undefined,
            });
            onSaved();
          } catch (error) {
            form.setError("root", { message: errorMessage(error) });
          }
        })}
      >
        <TaskFields includeTemplates={!initial} />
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
      </form>
    </FormProvider>
  );
}
