import { returnLink } from "@/shared/lib/navigation";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import { heroQuery } from "@/entities/hero";
import { todayQuery } from "@/entities/task";
import { walletQuery } from "@/entities/wallet";
import { AddTaskButton, TaskList } from "@/features/task-editor";
import {
  CompletionModal,
  useToggleTaskDone,
} from "@/features/toggle-task-done";
import { SoftReturn } from "@/features/streak-actions";
import { localDate, displayDate } from "@/shared/lib/calendar";
import { QueryState, SkeletonList } from "@/shared/ui/query-state";
import { DailyHero } from "./DailyHero";
import css from "./TodayDashboard.module.css";

/** Герой, ближайшие дела и закреплённая награда. */
export default function TodayDashboard() {
  const date = localDate();
  const today = useQuery(todayQuery(date));
  const hero = useQuery(heroQuery);
  const wallet = useQuery(walletQuery);
  const completion = useToggleTaskDone(date);
  const next = today.data?.items.find(({ done }) => !done);
  const reward = today.data?.goalOfTheWeek;
  return (
    <div className={css.dashboard}>
      <section className={css.hero} data-testid="today-next-step">
        <h1>Сегодня</h1>
        <p className={css.subtitle}>Твой следующий шаг</p>
        <QueryState query={hero}>
          {(current) => <DailyHero hero={current} />}
        </QueryState>
      </section>
      <div className={css.plan}>
        <section className={css.quests}>
          <div className={css.heading}>
            <h2>Квесты дня</h2>
            {today.data && (
              <span>
                {today.data.doneCount} из {today.data.total}
              </span>
            )}
            <AddTaskButton />
          </div>
          {today.data?.dailyTarget === 1 && (
            <p>Сегодня достаточно одного дела.</p>
          )}
          <QueryState query={today} loading={<SkeletonList />}>
            {({ items }) => (
              <TaskList
                daily
                items={items}
                toggle={completion.toggle}
                pending={completion.pending}
              />
            )}
          </QueryState>
        </section>
        {next ? (
          <Button
            className={css.start}
            fullWidth
            size="lg"
            isPending={completion.pending}
            data-testid="today-start-quest"
            title={next.title}
            onClick={() => completion.toggle(next)}
          >
            <Icon name="play" fill="currentColor" size={17} />
            Начать квест
            <span className={css.target}>{next.title}</span>
          </Button>
        ) : (
          today.data && (
            <p className={css.message}>
              {today.data.total
                ? "Все дела на сегодня выполнены."
                : "Добавь первое дело на сегодня."}
            </p>
          )
        )}
        {reward && (
          <QueryState query={wallet}>
            {({ coins }) => {
              const percent =
                reward.cost > 0
                  ? Math.min(100, Math.round((coins * 100) / reward.cost))
                  : 100;
              return (
                <Link
                  className={css.reward}
                  to="/rewards"
                  aria-label={`В магазин наград. Награда недели: ${reward.title}, ${coins} из ${reward.cost} монет`}
                >
                  <span className={css.rewardIcon}>
                    {reward.icon === "🎬" ? (
                      <Icon name="lq-clapperboard" size={48} />
                    ) : (
                      reward.icon
                    )}
                  </span>
                  <div className={css.rewardInfo}>
                    <div>
                      <strong>{reward.title}</strong>
                      <b>
                        <Icon name="lq-coin" size={18} />
                        {coins} / {reward.cost}
                      </b>
                    </div>
                    <div className={css.progress}>
                      <ProgressBar
                        value={percent}
                        aria-label="Прогресс к награде"
                      />
                      <b>{percent}%</b>
                    </div>
                  </div>
                </Link>
              );
            }}
          </QueryState>
        )}
        <div className={css.links}>
          <Link to="/tasks">Все дела</Link>
          <Link to={returnLink("/habits", "/today")}>Привычки</Link>
          <Link
            to={returnLink("/tasks/new", "/today")}
            data-testid="today-create-task"
          >
            Создать дело
          </Link>
          <time dateTime={date}>{displayDate(date)}</time>
        </div>
      </div>
      <SoftReturn />
      <CompletionModal {...completion} />
    </div>
  );
}
