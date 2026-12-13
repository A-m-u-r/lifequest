import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { Input } from "@repo/ui/atoms/input";
import { useDisclosure } from "@repo/ui/hooks/use-disclosure";
import { Modal } from "@repo/ui/organisms/modal";
import { streakQuery } from "@/entities/streak";
import type { Streak } from "@/entities/streak";
import { weekdays } from "@/entities/task";
import { displayDate } from "@/shared/lib/calendar";
import { ActionDialog } from "@/shared/ui/action-dialog";
import { QueryState } from "@/shared/ui/query-state";
import { Panel, screenCss as css } from "@/shared/ui/screen";
import {
  useAcknowledgeReturn,
  useFreeze,
  useReduceLoad,
  useVacation,
} from "../model/useStreakActions";
import styles from "./StreakActions.module.css";

const markers = {
  done: ["check", "выполнено"],
  freeze: ["snowflake", "заморозка"],
  rest: ["umbrella", "каникулы"],
  empty: ["minus", "без отметки"],
} as const;

/** Календарь серии с доступными статусами дней. */
export function RhythmCalendar({ days }: { days: Streak["days"] }) {
  return (
    <ul
      className={styles.days}
      aria-label="Календарь ритма"
      data-testid="streak-calendar"
    >
      {days.map(({ date, state }, index) => (
        <li key={date} data-state={state}>
          <span>{weekdays[index % 7].label}</span>
          <Icon name={markers[state][0]} />
          <span className={styles.sr}>
            {displayDate(date)} · {markers[state][1]}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Серия, заморозка и каникулы. */
export function StreakActions() {
  const query = useQuery(streakQuery);
  const freezeDialog = useDisclosure();
  const vacationDialog = useDisclosure();
  const freeze = useFreeze();
  const vacation = useVacation();
  const reduce = useReduceLoad();
  const form = useForm<{ days: number }>({ defaultValues: { days: 7 } });
  return (
    <Panel tone="blue">
      <div className={css.row}>
        <h2>Твой ритм</h2>
        <Icon name="flame" />
      </div>
      <QueryState query={query}>
        {(streak) => (
          <>
            <p>
              {streak.length} дн. в серии · {streak.freezesLeft} заморозок
              осталось
            </p>
            <RhythmCalendar days={streak.days} />
            {streak.vacationUntil && (
              <p>
                Каникулы до {displayDate(streak.vacationUntil)} включительно.
              </p>
            )}
            <div className={css.actions}>
              <Button
                size="sm"
                variant="secondary"
                disabled={!streak.freezesLeft}
                data-testid="goals-freeze-button"
                onClick={freezeDialog.onOpen}
              >
                <Icon name="snowflake" />
                Включить
              </Button>
              <Button
                size="sm"
                variant="secondary"
                data-testid="goals-vacation-button"
                onClick={vacationDialog.onOpen}
              >
                Режим каникул
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={streak.reducedLoad}
                isPending={reduce.isPending}
                data-testid="goals-reduce-button"
                onClick={() => reduce.mutate()}
              >
                {streak.reducedLoad ? "Нагрузка снижена" : "Снизить нагрузку"}
              </Button>
            </div>
            <ActionDialog
              title="Заморозить серию?"
              isOpen={freezeDialog.isOpen}
              onClose={freezeDialog.onClose}
              label="Включить"
              pending={freeze.isPending}
              confirm={() =>
                freeze.mutate(undefined, { onSuccess: freezeDialog.onClose })
              }
            >
              <p>
                Одна заморозка сохранит серию при пропуске. Осталось:{" "}
                {streak.freezesLeft}.
              </p>
            </ActionDialog>
            <Modal
              title="Режим каникул"
              data-testid="goals-vacation-modal"
              isOpen={vacationDialog.isOpen}
              onClose={() => {
                if (!vacation.isPending) vacationDialog.onClose();
              }}
            >
              <Modal.Body>
                <form
                  className={css.form}
                  noValidate
                  onSubmit={form.handleSubmit(({ days }) => {
                    vacation.mutate(days, {
                      onSuccess: vacationDialog.onClose,
                    });
                  })}
                >
                  <p>Поставь серию на паузу на срок от 1 до 14 дней.</p>
                  <Input
                    label="Дни паузы"
                    type="number"
                    min={1}
                    max={14}
                    required
                    fullWidth
                    state={form.formState.errors.days ? "error" : "default"}
                    errorMessage={form.formState.errors.days?.message}
                    {...form.register("days", {
                      valueAsNumber: true,
                      validate: (value) =>
                        (Number.isInteger(value) &&
                          value >= 1 &&
                          value <= 14) ||
                        "Выберите от 1 до 14 дней.",
                    })}
                  />
                  <Button type="submit" isPending={vacation.isPending}>
                    Включить каникулы
                  </Button>
                </form>
              </Modal.Body>
            </Modal>
          </>
        )}
      </QueryState>
    </Panel>
  );
}

/** Однократное сообщение о мягком возврате после пропуска. */
export function SoftReturn() {
  const streak = useQuery(streakQuery);
  const [dismissed, setDismissed] = useState(false);
  const acknowledge = useAcknowledgeReturn();
  const reduce = useReduceLoad();
  const close = () => {
    setDismissed(true);
    acknowledge.mutate();
  };
  return (
    <Modal
      title="Пропустил день? Всё в порядке"
      isOpen={Boolean(streak.data?.softReturn && !dismissed)}
      onClose={close}
    >
      <Modal.Body className={css.stack}>
        <p>
          Уровень и монеты сохранились. Можно вернуться с одного небольшого
          дела.
        </p>
        {streak.data && <RhythmCalendar days={streak.data.days} />}
      </Modal.Body>
      <Modal.Footer>
        {!streak.data?.reducedLoad && (
          <Button
            variant="secondary"
            isPending={reduce.isPending}
            onClick={() => reduce.mutate(undefined, { onSuccess: close })}
          >
            Снизить нагрузку
          </Button>
        )}
        <Button onClick={close}>К делам</Button>
      </Modal.Footer>
    </Modal>
  );
}
