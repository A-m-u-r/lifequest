import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { Input } from "@repo/ui/atoms/input";
import { Select } from "@repo/ui/atoms/select";
import { Chip } from "@repo/ui/atoms/chip";
import { weekdays } from "@/entities/task";
import { spheresQuery, templatesQuery } from "@/entities/catalog";
import { goalsQuery } from "@/entities/goal";
import type { TaskInput, TaskKind } from "@/shared/api";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { FieldSkeleton, QueryState } from "@/shared/ui/query-state";
import css from "../TaskForm.module.css";

function ScheduleFields({ kind }: { kind: TaskKind }) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<TaskInput>();
  return kind === "quest" ? (
    <Input
      label="Дата выполнения"
      fullWidth
      type="date"
      required
      data-testid="task-date-input"
      state={errors.date ? "error" : "default"}
      errorMessage={errors.date?.message}
      {...register("date", { required: "Выберите дату." })}
    />
  ) : (
    <Controller
      name="weekdays"
      control={control}
      rules={{
        validate: (value) =>
          Boolean(value?.length) || "Выберите хотя бы один день.",
      }}
      render={({ field, fieldState }) => (
        <fieldset className={css.fieldset}>
          <legend>Повтор по дням</legend>
          <div className={css.actions}>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => field.onChange([1, 2, 3, 4, 5, 6, 0])}
            >
              Каждый день
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => field.onChange([1, 2, 3, 4, 5])}
            >
              По будням
            </Button>
          </div>
          <div className={css.days}>
            {weekdays.map(({ id, label }) => {
              const current = field.value ?? [];
              const selected = current.includes(id);
              return (
                <Chip
                  key={id}
                  selected={selected}
                  aria-pressed={selected}
                  data-testid={`task-habit-weekday-${id}`}
                  onClick={() =>
                    field.onChange(
                      selected
                        ? current.filter((day) => day !== id)
                        : [...current, id],
                    )
                  }
                >
                  {label}
                </Chip>
              );
            })}
          </div>
          {fieldState.error && (
            <p role="alert" className={css.error}>
              {fieldState.error.message}
            </p>
          )}
        </fieldset>
      )}
    />
  );
}

export function TaskFields({
  includeTemplates,
  todayOnly,
}: {
  includeTemplates: boolean;
  todayOnly?: boolean;
}) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<TaskInput>();
  const kind = useWatch({ control, name: "kind" });
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const templatesId = useId();
  const spheres = useQuery(spheresQuery);
  const goals = useQuery({ ...goalsQuery, enabled: kind === "habit" });
  const templates = useQuery({
    ...templatesQuery,
    enabled: includeTemplates && kind === "quest",
  });

  return (
    <>
      <Input
        label="Название"
        placeholder={
          kind === "habit"
            ? "Например, утренняя зарядка"
            : "Например, прочитать главу"
        }
        fullWidth
        required
        data-testid="task-form-title-input"
        maxLength={120}
        state={errors.title ? "error" : "default"}
        errorMessage={errors.title?.message}
        {...register("title", {
          validate: (value) => Boolean(value.trim()) || "Введите название.",
        })}
      />
      {includeTemplates && kind === "quest" && (
        <QueryState
          query={templates}
          loading={<Skeleton width="min(100%, 218px)" height={34} />}
        >
          {(items) =>
            items.length > 0 && (
              <div className={css.templatesArea}>
                <Button
                  variant="ghost"
                  size="sm"
                  className={css.templateToggle}
                  aria-expanded={templatesOpen}
                  aria-controls={templatesId}
                  onClick={() => setTemplatesOpen((open) => !open)}
                >
                  <Icon name="chevron-down" />
                  Выбрать готовый шаблон
                </Button>
                <div
                  id={templatesId}
                  className={css.templates}
                  hidden={!templatesOpen}
                >
                  {items.map((template) => (
                    <Button
                      key={template.id}
                      className={css.template}
                      variant="secondary"
                      size="sm"
                      data-testid={`task-template-button-${template.id}`}
                      onClick={() => {
                        setValue("title", template.title, {
                          shouldValidate: true,
                        });
                        setValue("difficulty", template.difficulty);
                        setValue("sphereId", template.sphereId);
                        setValue("templateId", template.id);
                        setTemplatesOpen(false);
                      }}
                    >
                      {template.title}
                    </Button>
                  ))}
                </div>
              </div>
            )
          }
        </QueryState>
      )}
      {!todayOnly && <ScheduleFields kind={kind} />}
      {kind === "habit" && goals.isPending && <FieldSkeleton />}
      {kind === "habit" && Boolean(goals.data?.length) && (
        <Select
          label="Связать с целью (необязательно)"
          data-testid="task-goal-select"
          {...register("goalId", {
            onChange: (event) => {
              const goal = goals.data?.find(
                ({ id }) => id === event.target.value,
              );
              if (goal)
                setValue("sphereId", goal.sphereId, { shouldDirty: true });
            },
          })}
        >
          <option value="">Без цели</option>
          {goals.data?.map(({ id, title }) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </Select>
      )}
      <p className={css.hint}>
        ИИ определит сложность и опыт. Сферу он тоже подберёт, если она не
        указана.
      </p>
      <details className={css.advanced}>
        <summary>Указать сферу вручную</summary>
        <QueryState query={spheres} loading={<FieldSkeleton />}>
          {(items) => (
            <Select
              label="Сфера жизни"
              data-testid="task-sphere-select"
              {...register("sphereId")}
            >
              <option value="">Без сферы</option>
              {items.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </Select>
          )}
        </QueryState>
      </details>
    </>
  );
}
