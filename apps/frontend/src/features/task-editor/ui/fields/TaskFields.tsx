import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@repo/ui/atoms/button";
import { Input } from "@repo/ui/atoms/input";
import { Chip } from "@repo/ui/atoms/chip";
import { Segment } from "@repo/ui/molecules/segment";
import { difficulties, weekdays } from "@/entities/task";
import { spheresQuery, templatesQuery } from "@/entities/catalog";
import type { TaskInput } from "@/shared/api";
import { QueryState } from "@/shared/ui/query-state";
import { screenCss as css } from "@/shared/ui/screen";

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
                <div className={css.actions}>
                  {items.map((template) => (
                    <Button
                      key={template.id}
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
              selectedKey={field.value}
              onSelectionChange={field.onChange}
            >
              {difficulties.map(({ id, label, xp }) => (
                <Segment.Item
                  key={id}
                  id={id}
                  data-testid={`task-difficulty-${id}`}
                >
                  {label} · {xp} XP
                </Segment.Item>
              ))}
            </Segment>
          </fieldset>
        )}
      />
      <QueryState query={spheres}>
        {(items) => (
          <label className={css.fieldset}>
            Сфера жизни
            <select
              {...register("sphereId")}
              data-testid="task-sphere-select"
              className={css.select}
            >
              <option value="">Без сферы</option>
              {items.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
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
              <div className={css.actions}>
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
