import { useQuery } from "@tanstack/react-query";
import {
  Link,
  useMatch,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import { Button } from "@repo/ui/atoms/button";
import { Chip } from "@repo/ui/atoms/chip";
import { Icon } from "@repo/ui/atoms/icon";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { ActiveHeroPortrait } from "@/entities/hero";
import { spheresQuery } from "@/entities/catalog";
import { goalQuery } from "@/entities/goal";
import { difficulties, taskQuery, weekdays, type Task } from "@/entities/task";
import { TaskForm, TaskActions } from "@/features/task-editor";
import {
  CompletionModal,
  useToggleTaskDone,
} from "@/features/toggle-task-done";
import {
  displayDate,
  localDate,
  shiftDate,
  weekday,
} from "@/shared/lib/calendar";
import { taskReturn, returnLink } from "@/shared/lib/navigation";
import { DetailSkeleton, QueryState } from "@/shared/ui/query-state";
import {
  BackLink,
  Panel,
  Screen,
  ScreenHeading,
  screenCss,
} from "@/shared/ui/screen";
import css from "./TaskCardPage.module.css";

const plural = new Intl.PluralRules("ru");
function dateLabel(day: string, today: string) {
  const date = displayDate(day);
  if (day === today) return "Сегодня, " + date;
  if (day === shiftDate(today, 1)) return "Завтра, " + date;
  return day.slice(0, 4) === today.slice(0, 4)
    ? date
    : date + " " + day.slice(0, 4);
}

function TaskDetails({ item, today }: { item: Task; today: string }) {
  const goal = useQuery({
    ...goalQuery(item.goalId ?? ""),
    enabled: !!item.goalId,
  });
  const spheres = useQuery({ ...spheresQuery, enabled: !!item.sphereId });
  const sphere = spheres.data?.find((s) => s.id === item.sphereId);
  const completion = useToggleTaskDone(today);
  const habit = item.kind === "habit";
  const days = item.weekdays ?? [];
  const next = habit
    ? Array.from({ length: 7 }, (_, offset) => shiftDate(today, offset)).find(
        (day) => days.includes(weekday(day)),
      )
    : item.date;
  const available =
    item.done || (habit ? next === today : !next || next <= today);
  const overdue = !item.done && !habit && !!item.date && item.date < today;
  const result =
    completion.latest?.earned && item.done ? completion.latest : undefined;
  const xp = result?.earned?.xp ?? item.xpReward;
  const coins = result?.earned?.coins ?? Math.floor(xp / 2);
  const form = plural.select(coins);
  const difficulty = difficulties.find((d) => d.id === item.difficulty);
  return (
    <>
      <header className={css.header}>
        <div className={css.tags}>
          <span className={css.kind}>
            <Icon name={habit ? "repeat" : "list-checks"} size={17} />
            {habit ? "Привычка" : "Дело"}
          </span>
          <Chip
            kind="status"
            tone={item.done ? "success" : overdue ? "warning" : "neutral"}
          >
            {item.done
              ? habit
                ? "Сегодня выполнено"
                : "Выполнено"
              : overdue
                ? "Просрочено"
                : available
                  ? "К выполнению"
                  : "Запланировано"}
          </Chip>
        </div>
        <h1>{item.title}</h1>
      </header>
      <Panel>
        <dl className={css.details}>
          <div>
            <dt>
              <Icon name="calendar-days" size={18} />
              {habit ? "Повтор" : "Дата"}
            </dt>
            <dd>
              {habit
                ? days.length === 7
                  ? "Каждый день"
                  : days.length
                    ? "По дням недели"
                    : "Дни не выбраны"
                : item.date
                  ? dateLabel(item.date, today)
                  : "Без даты"}
            </dd>
          </div>
          {habit && (
            <div className={css.schedule}>
              <dt className={css.srOnly}>Дни повторения</dt>
              <dd>
                {weekdays.map((day) => (
                  <span
                    key={day.id}
                    data-active={days.includes(day.id)}
                    aria-current={
                      day.id === weekday(today) ? "date" : undefined
                    }
                    aria-label={
                      day.label +
                      (days.includes(day.id)
                        ? " — по расписанию"
                        : " — выходной")
                    }
                  >
                    {day.label}
                  </span>
                ))}
              </dd>
            </div>
          )}
          <div>
            <dt>
              <Icon name="chart-column-increasing" size={18} />
              Сложность
            </dt>
            <dd>{difficulty?.label}</dd>
          </div>
          {item.sphereId && (spheres.isPending || sphere) && (
            <div>
              <dt>
                <Icon name="sprout" size={18} />
                Сфера
              </dt>
              <dd>{sphere?.name ?? <Skeleton width={88} height={18} />}</dd>
            </div>
          )}
          {item.goalId && (
            <div>
              <dt>
                <Icon name="target" size={18} />
                Цель
              </dt>
              <dd>
                {goal.isPending ? (
                  <Skeleton width={106} height={18} />
                ) : (
                  <Link
                    className={css.goal}
                    to={`/goals/${encodeURIComponent(item.goalId)}`}
                  >
                    {goal.data?.title ?? "Открыть цель"}
                    <Icon
                      className={css.forward}
                      name="chevron-left"
                      size={16}
                    />
                  </Link>
                )}
              </dd>
            </div>
          )}
        </dl>
        <div
          className={css.reward}
          data-done={item.done}
          data-testid={result ? "task-card-result" : undefined}
        >
          <div>
            <strong>{item.done ? "Награда получена" : "За выполнение"}</strong>
            <div className={css.amounts}>
              <span>
                <Icon name="lq-sparkle" size={18} />+{xp} XP
              </span>
              <span>
                <Icon name="lq-coin" size={20} />+{coins}{" "}
                {form === "one"
                  ? "монета"
                  : form === "few"
                    ? "монеты"
                    : "монет"}
              </span>
            </div>
          </div>
          <ActiveHeroPortrait />
        </div>
        {result && (
          <Link className={css.balance} to="/rewards">
            <Icon name="gift" size={18} />
            Магазин наград
            <span>
              <Icon name="lq-coin" size={17} />
              {result.wallet.coins}
              <Icon className={css.forward} name="chevron-left" size={16} />
            </span>
          </Link>
        )}
        <Button
          data-testid="task-card-done-button"
          fullWidth
          size="lg"
          className={css.complete}
          variant={item.done ? "secondary" : "primary"}
          aria-describedby={!available || item.done ? "task-hint" : undefined}
          disabled={!available}
          isPending={completion.pendingIds.includes(item.id)}
          onClick={() => completion.toggle(item)}
        >
          <Icon name={item.done ? "refresh-cw" : "check"} size={20} />
          {item.done
            ? "Отменить отметку"
            : habit
              ? "Отметить сегодня"
              : "Выполнить дело"}
        </Button>
        {(!available || item.done) && (
          <p className={css.hint} id="task-hint">
            {item.done
              ? "При отмене спишутся полученные XP и монеты."
              : next
                ? `Можно отметить ${next === shiftDate(today, 1) ? "завтра" : dateLabel(next, today)}.`
                : "Выбери дни повторения в настройках привычки."}
          </p>
        )}
      </Panel>
      <CompletionModal {...completion} />
    </>
  );
}

export default function TaskCardPage() {
  const [params] = useSearchParams();
  const { backTo, backLabel } = taskReturn(params);
  const { id = "" } = useParams();
  const date = localDate();
  const task = useQuery(taskQuery(id, date));
  const editing = Boolean(useMatch("/tasks/:id/edit"));
  const navigate = useNavigate();
  const details = returnLink(`/tasks/${encodeURIComponent(id)}`, backTo);
  return (
    <Screen>
      <div className={screenCss.row}>
        <BackLink
          to={editing ? details : backTo}
          label={editing ? "К карточке" : backLabel}
        />
        {!editing && task.data && (
          <TaskActions
            task={task.data}
            onDeleted={() => navigate(backTo, { replace: true })}
          />
        )}
      </div>
      <QueryState
        query={task}
        loading={<DetailSkeleton kind={editing ? "edit" : "task"} />}
      >
        {(item) =>
          editing ? (
            <>
              <ScreenHeading title="Изменить дело" />
              <Panel>
                <TaskForm
                  key={item.id}
                  initial={item}
                  onSaved={() => navigate(details, { replace: true })}
                />
              </Panel>
            </>
          ) : (
            <TaskDetails key={item.id} item={item} today={date} />
          )
        }
      </QueryState>
    </Screen>
  );
}
