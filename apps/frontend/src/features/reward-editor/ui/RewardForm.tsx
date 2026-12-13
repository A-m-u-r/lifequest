import { Controller, useForm } from "react-hook-form";
import { Button } from "@repo/ui/atoms/button";
import { Checkbox } from "@repo/ui/atoms/checkbox";
import { Input } from "@repo/ui/atoms/input";
import { TextArea } from "@repo/ui/atoms/textarea";
import type { RewardInput } from "@/shared/api";
import { errorMessage } from "@/shared/lib/mutations";
import { screenCss as css } from "@/shared/ui/screen";
import { useCreateReward } from "../model/useCreateReward";

const symbols = [
  { icon: "🎬", label: "Кино" },
  { icon: "☕", label: "Кофе" },
  { icon: "🎮", label: "Игра" },
  { icon: "📚", label: "Книга" },
  { icon: "🎁", label: "Подарок" },
];

/** Настраивает название, символ, цену и закрепление награды. */
export function RewardForm({ onSaved }: { onSaved: () => void }) {
  const form = useForm<RewardInput>({
    defaultValues: {
      title: "",
      icon: "🎁",
      cost: 50,
      pinned: false,
      description: "",
    },
  });
  const create = useCreateReward();
  const errors = form.formState.errors;
  return (
    <form
      className={css.form}
      data-testid="reward-create-form"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await create.mutateAsync({
            ...values,
            title: values.title.trim(),
            description: values.description?.trim(),
            cost: Math.trunc(values.cost),
          });
          onSaved();
        } catch (error) {
          form.setError("root", { message: errorMessage(error) });
        }
      })}
    >
      <Input
        label="Название награды"
        fullWidth
        required
        maxLength={120}
        state={errors.title ? "error" : "default"}
        errorMessage={errors.title?.message}
        {...form.register("title", {
          validate: (value) => Boolean(value.trim()) || "Введите название.",
        })}
      />
      <TextArea
        label="Описание"
        fullWidth
        maxLength={500}
        {...form.register("description")}
      />
      <Controller
        name="icon"
        control={form.control}
        render={({ field }) => (
          <label className={css.fieldset}>
            Иконка награды
            <select className={css.select} {...field}>
              {symbols.map(({ icon, label }) => (
                <option key={icon} value={icon}>
                  {icon} {label}
                </option>
              ))}
            </select>
          </label>
        )}
      />
      <Controller
        name="cost"
        control={form.control}
        render={({ field }) => (
          <fieldset className={css.fieldset}>
            <legend>Цена в монетах</legend>
            <Input
              fullWidth
              type="number"
              min={1}
              max={100000}
              required
              inputMode="numeric"
              state={errors.cost ? "error" : "default"}
              errorMessage={errors.cost?.message}
              {...field}
              value={field.value ?? ""}
              onChange={(event) => field.onChange(Number(event.target.value))}
            />
          </fieldset>
        )}
      />
      <Controller
        name="pinned"
        control={form.control}
        render={({ field }) => (
          <Checkbox checked={field.value} onChange={field.onChange}>
            Закрепить на главной
          </Checkbox>
        )}
      />
      {errors.root && (
        <p role="alert" className={css.error}>
          {errors.root.message}
        </p>
      )}
      <Button
        type="submit"
        isPending={create.isPending}
        data-testid="reward-save-button"
      >
        Сохранить
      </Button>
    </form>
  );
}
