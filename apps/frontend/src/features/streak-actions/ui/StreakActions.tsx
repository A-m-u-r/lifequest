import { AsyncForm, SubmitButton } from "@/shared/ui/async-form";
import { useLiveForm } from "@/shared/lib/use-live-form";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { Input } from "@repo/ui/atoms/input";
import { useDisclosure } from "@repo/ui/hooks/use-disclosure";
import { Modal } from "@repo/ui/organisms/modal";
import { streakQuery } from "@/entities/streak";
import type { Streak } from "@/entities/streak";
import { weekdays } from "@/entities/task";
import { displayDate, localDate, weekday } from "@/shared/lib/calendar";
import { ActionDialog } from "@/shared/ui/action-dialog";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { QueryState } from "@/shared/ui/query-state";
import { Panel, screenCss as css } from "@/shared/ui/screen";
import {
  useAcknowledgeReturn,
  useEndVacation,
  useFreeze,
  useReduceLoad,
  useVacation,
} from "../model/useStreakActions";
import styles from "./StreakActions.module.css";

/** Заморозок в запасе на неделю — как FREEZE_LIMIT_PER_WEEK на бэкенде. */
const FREEZES_TOTAL = 2;

const markers = {
  done: ["check", "выполнено"],
  freeze: ["snowflake", "заморозка"],
  rest: ["umbrella", "каникулы"],
  empty: ["minus", "без отметки"],
} as const;

/** Календарь серии: семь дней недели, сегодня выделен. */
export function RhythmCalendar({ days }: { days: Streak["days"] }) {
  const today = localDate();
  return (
    <ul
      className={styles.days}
      aria-label="Календарь ритма"
      data-testid="streak-calendar"
    >
      {days.map(({ date, state }) => (
        <li
          key={date}
          data-state={state}
          data-today={date === today ? "" : undefined}
        >
          <span className={styles.dayLabel}>
            {weekdays.find(({ id }) => id === weekday(date))?.label}
          </span>
          <span className={styles.dayBadge}>
            <Icon name={markers[state][0]} size={14} />
          </span>
          <span className={styles.sr}>
            {date} · {markers[state][1]}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Серия, заморозки и каникулы в карточке «Ритм недели». */
export function StreakActions() {
  const query = useQuery(streakQuery);
  const freezeDialog = useDisclosure();
  const vacationDialog = useDisclosure();
  const freeze = useFreeze();
  const vacation = useVacation();
  const endVacation = useEndVacation();
  const reduce = useReduceLoad();
  const form = useLiveForm<{ days: number }>({ defaultValues: { days: 7 } });
  return (
    <Panel testId="goals-rhythm-panel">
      <div className={styles.head}>
        <h2 className={styles.title}>Ритм недели</h2>
        {query.data && (
          <span className={styles.streakPill} data-testid="streak-length">
            Серия: {query.data.length} {pluralDays(query.data.length)} подряд
          </span>
        )}
      </div>
      <QueryState
        query={query}
        loading={
          <>
            <Skeleton width="55%" height={21} />
            <div
              className={styles.days}
              role="status"
              aria-label="Загружаем ритм недели"
            >
              {Array.from({ length: 7 }, (_, i) => (
                <Skeleton key={i} height={62} />
              ))}
            </div>
            <div className={styles.actions}>
              <Skeleton width="47%" height={36} />
              <Skeleton width="47%" height={36} />
            </div>
          </>
        }
      >
        {(streak) => (
          <>
            <p className={styles.freezes}>
              Заморозки: <b>{streak.freezesLeft}</b> из {FREEZES_TOTAL}
              <span className={styles.dots} aria-hidden="true">
                {Array.from({ length: FREEZES_TOTAL }, (_, index) => (
                  <i
                    key={index}
                    data-filled={index < streak.freezesLeft ? "" : undefined}
                  />
                ))}
              </span>
            </p>
            {streak.vacationUntil && (
              <p className={styles.vacationLine}>
                Каникулы до {displayDate(streak.vacationUntil)} включительно
              </p>
            )}
            <RhythmCalendar days={streak.days} />
            <div className={styles.actions}>
              <Button
                className={styles.freezeAction}
                disabled={!streak.freezesLeft}
                data-testid="goals-freeze-button"
                onClick={freezeDialog.onOpen}
              >
                Заморозить день
              </Button>
              <Button
                className={styles.vacationAction}
                data-testid="goals-vacation-button"
                isPending={endVacation.isPending}
                onClick={() =>
                  streak.vacationUntil
                    ? endVacation.mutate()
                    : vacationDialog.onOpen()
                }
              >
                {streak.vacationUntil ? "Завершить каникулы" : "Режим каникул"}
                {streak.vacationUntil && (
                  <span className={styles.actionBadge}>
                    До {displayDate(streak.vacationUntil)}
                  </span>
                )}
              </Button>
              <Button
                className={styles.reduceAction}
                variant="secondary"
                disabled={streak.reducedLoad}
                isPending={reduce.isPending}
                data-testid="goals-reduce-button"
                onClick={() => reduce.mutate()}
              >
                Снизить нагрузку
              </Button>
            </div>
            {streak.vacationUntil && (
              <p
                className={styles.protectedBanner}
                data-testid="streak-protected"
              >
                Каникулы активны до {displayDate(streak.vacationUntil)}. Можно
                завершить их сейчас; прошедшие дни останутся защищёнными.
                <Icon name="circle-check" size={16} />
              </p>
            )}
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
                <AsyncForm
                  ready={form.formState.isValid}
                  pending={form.formState.isSubmitting || vacation.isPending}
                  className={css.form}
                  noValidate
                  onSubmit={form.submit(({ days }) => {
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
                  <SubmitButton>Включить каникулы</SubmitButton>
                </AsyncForm>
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

function pluralDays(count: number) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return "день";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "дня";
  return "дней";
}
