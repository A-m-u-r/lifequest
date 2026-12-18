import { AsyncForm, SubmitButton } from "@/shared/ui/async-form";
import { useLiveForm } from "@/shared/lib/use-live-form";
import type { ReactNode } from "react";
import { Controller } from "react-hook-form";

import { Checkbox } from "@repo/ui/atoms/checkbox";
import { Input } from "@repo/ui/atoms/input";
import { TextArea } from "@repo/ui/atoms/textarea";
import { Select } from "@repo/ui/atoms/select";
import { HelpTip } from "@repo/ui/molecules/help-tip";
import type { RewardInput } from "@/entities/reward";
import { useCreateReward } from "@/entities/reward";

import css from "./RewardForm.module.css";

const symbolOptions = [
  { icon: "🎬", label: "Кино" },
  { icon: "☕", label: "Кофе" },
  { icon: "🎮", label: "Игра" },
  { icon: "📚", label: "Книга" },
  { icon: "🎁", label: "Подарок" },
].map(({ icon, label }) => ({ value: icon, label: `${icon} ${label}` }));

/** Монеты — игровая валюта за выполненные дела и привычки. */
const costTip: ReactNode = (
  <>
    Цена в монетах — сколько игровых монет спишется при обмене. Монеты
    начисляются за выполненные дела и привычки.
  </>
);

/** Настраивает название, символ, цену и закрепление награды. */
export function RewardForm({
  onSaved,
  initial,
}: {
  onSaved: () => void;
  initial?: Pick<RewardInput, "title" | "icon" | "cost">;
}) {
  const form = useLiveForm<RewardInput>({
    defaultValues: {
      title: initial?.title ?? "",
      icon: initial?.icon ?? "🎁",
      cost: initial?.cost ?? 50,
      pinned: false,
      description: "",
    },
  });
  const create = useCreateReward();
  const errors = form.formState.errors;
  return (
    <AsyncForm
      ready={form.formState.isValid}
      pending={form.formState.isSubmitting}
      data-dirty={form.formState.isDirty}
      className={css.form}
      data-testid="reward-create-form"
      noValidate
      onSubmit={form.submit(async (values) => {
        await create.mutateAsync({
          ...values,
          title: values.title.trim(),
          description: values.description?.trim(),
        });
        onSaved();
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
        label="Описание (необязательно)"
        fullWidth
        maxLength={500}
        {...form.register("description")}
      />
      <Controller
        name="icon"
        control={form.control}
        render={({ field }) => (
          <Select label="Иконка награды" options={symbolOptions} {...field} />
        )}
      />
      <Controller
        name="cost"
        rules={{
          validate: (value) =>
            (Number.isInteger(value) && value >= 1 && value <= 100000) ||
            "Введите целое число от 1 до 100 000.",
        }}
        control={form.control}
        render={({ field }) => (
          <Input
            label={
              <>
                Цена в монетах{" "}
                <HelpTip title="Что это такое" steps={[{ text: costTip }]} />
              </>
            }
            fullWidth
            type="number"
            min={1}
            max={100000}
            required
            inputMode="numeric"
            state={errors.cost ? "error" : "default"}
            errorMessage={errors.cost?.message}
            {...field}
            value={Number.isNaN(field.value) ? "" : field.value}
            onChange={(event) => field.onChange(event.target.valueAsNumber)}
          />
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
      {form.submitError && (
        <p role="alert" className={css.error}>
          {form.submitError}
        </p>
      )}
      <SubmitButton data-testid="reward-save-button">Сохранить</SubmitButton>
    </AsyncForm>
  );
}
