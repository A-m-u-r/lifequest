import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@repo/ui/atoms/button";
import { Input } from "@repo/ui/atoms/input";
import { Select } from "@repo/ui/atoms/select";
import { Chip } from "@repo/ui/atoms/chip";
import { Segment } from "@repo/ui/molecules/segment";
import { difficulties, weekdays } from "@/entities/task";
import { spheresQuery, templatesQuery } from "@/entities/catalog";
import type { TaskInput } from "@/shared/api";
import { QueryState } from "@/shared/ui/query-state";
import css from "../TaskForm.module.css";

export function TaskFields({
  includeTemplates,
}: {
  includeTemplates: boolean;
}) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<TaskInput>();
  const kind = useWatch({ control, name: "kind" });
  const spheres = useQuery(spheresQuery);
  const templates = useQuery({
    ...templatesQuery,
    enabled: includeTemplates && kind === "quest",
  });

  return (
    <>
      {includeTemplates && kind === "quest" && (
        <QueryState query={templates}>
          {(items) =>
            items.length > 0 && (
              <fieldset className={css.fieldset}>
                <legend>Быстрые шаблоны</legend>
                <div className={css.templates}>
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
                      }}
                    >
                      {template.title}
                    </Button>
                  ))}
                </div>
              </fieldset>
            )
          }
        </QueryState>
      )}
      <Input
        label="Название"
        placeholder={
          kind === "habit" ? "Например, утренняя зарядка" : undefined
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
      <Controller
        control={control}
        name="difficulty"
        render={({ field }) => (
          <fieldset className={css.fieldset}>
            <legend>Сложность</legend>
            <Segment
              className={css.difficulty}
              selectedKey={field.value}
              onSelectionChange={field.onChange}
            >
              {difficulties.map(({ id, label, xp }) => (
                <Segment.Item
                  key={id}
                  id={id}
                  data-testid={`task-difficulty-${id}`}
                >
                  <span>{label}</span>
                  <span className={css.reward}>{xp} XP</span>
                </Segment.Item>
              ))}
            </Segment>
          </fieldset>
        )}
      />
      <QueryState query={spheres}>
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
      {kind === "quest" ? (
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
      )}
    </>
  );
}
