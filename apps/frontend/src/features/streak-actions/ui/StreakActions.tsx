import { AsyncForm, SubmitButton } from "@/shared/ui/async-form";
import { useLiveForm } from "@/shared/lib/use-live-form";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { HelpTip } from "@repo/ui/molecules/help-tip";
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
  useRestoreLoad,
  useVacation,
} from "../model/useStreakActions";
import styles from "./StreakActions.module.css";

/** Заморозок в запасе на неделю — как FREEZE_LIMIT_PER_WEEK на бэкенде. */
const FREEZES_TOTAL = 2;

const markers = {
  done: ["check", "выполнено"],
  freeze: ["snowflake", "заморозка"],
  rest: ["coffee", "каникулы"],
  empty: ["", "без отметки"],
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
          aria-current={date === today ? "date" : undefined}
          aria-label={
            displayDate(date) +
            " · " +
            (date === today ? "сегодня · " : "") +
            (date > today && state === "empty" ? "впереди" : markers[state][1])
          }
        >
          <span>{weekdays.find(({ id }) => id === weekday(date))?.label}</span>
          <span className={styles.dayBadge}>
            {Number(date.slice(-2))}
            {state !== "empty" && (
              <i>
                <Icon name={markers[state][0]} size={12} />
              </i>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

function RhythmOption({
  icon,
  label,
  hint,
  onClick,
  pending,
  disabled,
  testId,
}: {
  icon: "snowflake" | "coffee" | "wind";
  label: string;
  hint: string;
  onClick: () => void;
  pending?: boolean;
  disabled?: boolean;
  testId: string;
}) {
  return (
    <Button
      variant="ghost"
      fullWidth
      className={styles.option}
      data-testid={testId}
      aria-label={label}
      aria-describedby={testId + "-hint"}
      onClick={onClick}
      isPending={pending}
      disabled={disabled}
    >
      <span className={styles.symbol} data-icon={icon}>
        <Icon name={icon} size={19} />
      </span>
      <span className={styles.copy}>
        {label}
        <small id={testId + "-hint"}>{hint}</small>
      </span>
      {!disabled && (
        <Icon className={styles.arrow} name="chevron-left" size={17} />
      )}
    </Button>
  );
}

function freezeInfo(streak: Streak) {
  const day = streak.yesterday;
  const left = day?.freezesLeft ?? streak.freezesLeft;
  const suffix = left + " из " + FREEZES_TOTAL;
  if (!day)
    return {
      label: "Заморозить день",
      hint: "Проверяем вчерашний день",
      disabled: true,
    };
  const date = displayDate(day.date);
  if (day.state !== "empty")
    return {
      label:
        day.state === "done"
          ? "Вчерашний день засчитан"
          : day.state === "rest"
            ? "Вчера были каникулы"
            : "Вчерашний день заморожен",
      hint:
        "Осталось заморозок — " + streak.freezesLeft + " из " + FREEZES_TOTAL,
      disabled: true,
    };
  return {
    label: "Заморозить вчерашний день",
    hint: left
      ? date + " · Доступно " + suffix
      : date + " · Заморозки за неделю закончились",
    disabled: !left,
  };
}

/** Серия, заморозки и каникулы в карточке «Ритм недели». */
export function StreakActions() {
  const query = useQuery(streakQuery);
  const freezeDialog = useDisclosure();
  const vacationDialog = useDisclosure();
  const freeze = useFreeze();
  const restore = useRestoreLoad();
  const vacation = useVacation();
  const endVacation = useEndVacation();
  const reduce = useReduceLoad();
  const form = useLiveForm<{ days: number }>({ defaultValues: { days: 7 } });
  return (
    <Panel testId="goals-rhythm-panel">
      <div className={styles.head}>
        <div className={styles.heading}>
          <h2 className={styles.title}>Ритм недели</h2>
          <HelpTip
            position="bottom_right"
            title="Как сохранить серию"
            steps={[
              {
                text: "Выполни хотя бы одно дело за день. Галочка отмечает засчитанный день, синяя рамка — сегодня.",
              },
              {
                text: "Снежинка защищает вчерашний пропуск. На неделю даются две заморозки.",
              },
              {
                text: "Чашка означает каникулы. Дни отдыха и заморозки сохраняют серию, но не увеличивают её.",
              },
            ]}
          />
        </div>
        {query.data ? (
          <span
            className={styles.streak}
            data-active={query.data.length > 0}
            data-testid="streak-length"
          >
            <Icon name={query.data.length ? "lq-flame" : "flame"} size={17} />
            {query.data.length
              ? `${query.data.length} ${pluralDays(query.data.length)} подряд`
              : "Нет серии"}
          </span>
        ) : (
          query.isPending && <Skeleton width={86} height={24} />
        )}
      </div>
      <QueryState
        query={query}
        loading={
          <>
            <Skeleton width="74%" height={20} />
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
              {[1, 2, 3].map((n) => (
                <div key={n} className={styles.placeholder}>
                  <Skeleton width={36} height={36} border="50%" />
                  <div className={styles.copy}>
                    <Skeleton width="60%" height={16} />
                    <Skeleton width="82%" height={14} />
                  </div>
                </div>
              ))}
            </div>
          </>
        }
      >
        {(streak) => {
          const today = streak.days.find((d) => d.date === localDate());
          const frozen = freezeInfo(streak);
          const away = streak.vacationUntil;
          const busy =
            freeze.isPending ||
            vacation.isPending ||
            endVacation.isPending ||
            reduce.isPending ||
            restore.isPending;
          return (
            <>
              <p
                className={styles.summary}
                data-testid={away ? "streak-protected" : undefined}
              >
                {away
                  ? `Каникулы до ${displayDate(away)} включительно. Серия защищена.`
                  : today?.state === "done"
                    ? "Сегодняшний день засчитан."
                    : streak.length
                      ? "Выполни одно дело сегодня, чтобы продолжить серию."
                      : "Начни серию с одного дела сегодня."}
              </p>
              <RhythmCalendar days={streak.days} />
              <div className={styles.actions}>
                <RhythmOption
                  icon="snowflake"
                  {...frozen}
                  disabled={busy || frozen.disabled}
                  testId="goals-freeze-button"
                  onClick={freezeDialog.onOpen}
                />
                <RhythmOption
                  icon="coffee"
                  label={away ? "Завершить каникулы" : "Режим каникул"}
                  hint={
                    away
                      ? "Прошедшие дни останутся защищёнными"
                      : "Пауза на 1–14 дней без потери серии"
                  }
                  testId="goals-vacation-button"
                  disabled={busy}
                  pending={endVacation.isPending}
                  onClick={() =>
                    away ? endVacation.mutate() : vacationDialog.onOpen()
                  }
                />
                <RhythmOption
                  icon="wind"
                  label={
                    streak.reducedLoad
                      ? "Вернуть обычную нагрузку"
                      : "Снизить нагрузку"
                  }
                  hint={
                    streak.reducedLoad
                      ? "Сейчас цель — одно дело в день"
                      : "Одно дело в день. Список дел сохранится"
                  }
                  testId="goals-reduce-button"
                  disabled={busy}
                  pending={reduce.isPending || restore.isPending}
                  onClick={() =>
                    streak.reducedLoad ? restore.mutate() : reduce.mutate()
                  }
                />
              </div>
              <ActionDialog
                title={`Заморозить ${streak.yesterday ? displayDate(streak.yesterday.date) : "вчерашний день"}?`}
                isOpen={freezeDialog.isOpen}
                onClose={freezeDialog.onClose}
                label="Включить"
                pending={freeze.isPending}
                confirm={() =>
                  freeze.mutate(undefined, { onSuccess: freezeDialog.onClose })
                }
              >
                <p>
                  Пропуск не прервёт серию. Потратишь одну заморозку. Отменить
                  заморозку нельзя.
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
          );
        }}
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
