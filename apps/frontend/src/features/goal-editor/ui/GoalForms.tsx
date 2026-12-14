import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Select } from "@repo/ui/atoms/select";
import { HelpTip } from "@repo/ui/molecules/help-tip";
import { useForm } from "react-hook-form";
import { Button } from "@repo/ui/atoms/button";
import { Input } from "@repo/ui/atoms/input";
import { Icon } from "@repo/ui/atoms/icon";
import { Modal } from "@repo/ui/organisms/modal";
import { useDisclosure } from "@repo/ui/hooks/use-disclosure";
import { spheresQuery } from "@/entities/catalog";
import type { GoalInput, StepInput } from "@/shared/api";
import { localDate } from "@/shared/lib/calendar";
import { errorMessage } from "@/shared/lib/mutations";
import { QueryState } from "@/shared/ui/query-state";
import { screenCss as css } from "@/shared/ui/screen";
import { useAddStep, useCreateGoal } from "../model/useGoals";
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
    Босс-цель — большая цель на недели и месяцы, разложенная на шаги. За каждый
    закрытый шаг герой получает опыт и монеты.
  </>
);

/**
 * Гранд-награда — то, ради чего цель берётся целиком.
 */
const grandRewardTip: ReactNode = (
  <>
    Гранд-награда — то, что ты забираешь себе, когда цель закрыта полностью.
    Пример: «поездка за город», «новый велосипед».
  </>
);

/**
 * Опыт за шаг — награда героя за каждый закрытый кусок цели.
 */
const stepTip: ReactNode = (
  <>
    Опыт за шаг — сколько XP получит герой, когда ты закроешь этот шаг цели.
    Монеты начисляются за сами дела.
  </>
);

/** Создание босс-цели со сферой, сроком и гранд-наградой. */
export function GoalForm({ onSaved }: { onSaved: (id: string) => void }) {
  const form = useForm<GoalInput>({
    defaultValues: { title: "", deadline: "", sphereId: "", grandReward: "" },
  });
  const spheres = useQuery(spheresQuery);
  const create = useCreateGoal();
  const errors = form.formState.errors;
  return (
    <form
      className={styles.form}
      data-testid="goal-form"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        try {
          const goal = await create.mutateAsync({
            ...values,
            title: values.title.trim(),
            grandReward: values.grandReward.trim(),
          });
          onSaved(goal.id);
        } catch (error) {
          form.setError("root", { message: errorMessage(error) });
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
        label="Срок"
        type="date"
        fullWidth
        required
        min={localDate()}
        state={errors.deadline ? "error" : "default"}
        errorMessage={errors.deadline?.message}
        {...form.register("deadline", {
          required: "Укажите дедлайн.",
          validate: (value) =>
            value >= localDate() || "Выберите сегодня или более позднюю дату.",
        })}
      />
      <QueryState query={spheres}>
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
      <Input
        label="Гранд-награда"
        placeholder="Например, поездка за город"
        fullWidth
        maxLength={120}
        {...form.register("grandReward")}
      />
      <p className={styles.hint}>
        <HelpTip
          title="Как это работает"
          steps={[
            { text: bossGoalTip },
            { text: sphereTip },
            { text: grandRewardTip },
          ]}
        />
        Что такое босс-цель, сфера и гранд-награда
      </p>
      {errors.root && (
        <p role="alert" className={css.error}>
          {errors.root.message}
        </p>
      )}
      <Button
        type="submit"
        isPending={create.isPending}
        disabled={!spheres.data?.length}
      >
        Создать цель
      </Button>
    </form>
  );
}

/** Добавляет отдельный шаг цели. */
export function AddGoalStepButton({ id }: { id: string }) {
  const dialog = useDisclosure();
  const form = useForm<StepInput>({
    defaultValues: { title: "", xpReward: 30 },
  });
  const add = useAddStep(id);
  const errors = form.formState.errors;
  const close = () => {
    if (!add.isPending) {
      dialog.onClose();
      form.reset();
    }
  };
  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        onClick={dialog.onOpen}
        data-testid="goal-step-add-button"
      >
        <Icon name="plus" />
        Добавить шаг
      </Button>
      <Modal title="Новый шаг" isOpen={dialog.isOpen} onClose={close}>
        <Modal.Body>
          <form
            className={css.form}
            noValidate
            onSubmit={form.handleSubmit(async (values) => {
              try {
                await add.mutateAsync({
                  ...values,
                  title: values.title.trim(),
                });
                dialog.onClose();
                form.reset();
              } catch (error) {
                form.setError("root", { message: errorMessage(error) });
              }
            })}
          >
            <Input
              label="Название шага"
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
            <div className={styles.hintField}>
              <HelpTip title="Что это такое" steps={[{ text: stepTip }]} />
              <span>Опыт за шаг</span>
            </div>
            <Input
              aria-label="Опыт за шаг"
              type="number"
              min={1}
              step={1}
              required
              fullWidth
              state={errors.xpReward ? "error" : "default"}
              errorMessage={errors.xpReward?.message}
              {...form.register("xpReward", {
                valueAsNumber: true,
                validate: (value) =>
                  (Number.isSafeInteger(value) && value > 0) ||
                  "Введите положительное целое число.",
              })}
            />
            {errors.root && (
              <p role="alert" className={css.error}>
                {errors.root.message}
              </p>
            )}
            <Button type="submit" isPending={add.isPending}>
              Добавить
            </Button>
          </form>
        </Modal.Body>
      </Modal>
    </>
  );
}
