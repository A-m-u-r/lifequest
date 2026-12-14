import { returnLink } from "@/shared/lib/navigation";
import { useQuery } from "@tanstack/react-query";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useState } from "react";
import { useSession } from "@/entities/auth";
import { useToast } from "@/shared/lib/contexts/toasts-context";
import { FocusSetup } from "./FocusSetup";
import { FocusTimer, type FocusSession } from "./FocusTimer";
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
import { localDate } from "@/shared/lib/calendar";
import { QueryState, SkeletonEntry } from "@/shared/ui/query-state";
import { DailyHero, DailyHeroSkeleton } from "./DailyHero";
import css from "./TodayDashboard.module.css";

/** Герой, ближайшие дела и закреплённая награда. */
export default function TodayDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSession().data;
  const { getToast } = useToast();
  const [choosing, setChoosing] = useState(false);
  const focus: FocusSession | undefined = location.state?.focus;
  const active = focus && user && focus.userId === user.id ? focus : undefined;
  const date = active?.date ?? localDate();
  const today = useQuery(todayQuery(date));
  const hero = useQuery(heroQuery);
  const wallet = useQuery(walletQuery);
  const completion = useToggleTaskDone(date);
  const available = today.data?.items.filter(({ done }) => !done) ?? [];
  const reward = today.data?.goalOfTheWeek;
  if (location.search === "?focus=1") {
    if (!active) return <Navigate replace to="/today" />;
    const exit = () => navigate("/today", { replace: true });
    return (
      <>
        <QueryState query={today} loading={<SkeletonEntry />}>
          {({ items }) => {
            const task = items.find((item) => item.id === active.taskId);
            if (!task || (task.done && !completion.pending))
              return <Navigate replace to="/today" />;
            return (
              <QueryState query={hero} loading={<DailyHeroSkeleton />}>
                {(current) => (
                  <FocusTimer
                    session={active}
                    hero={current}
                    task={task}
                    pending={completion.pending}
                    onExit={exit}
                    onConfirm={() => {
                      if (
                        task.done ||
                        completion.pending ||
                        Date.now() < active.endAt
                      )
                        return;
                      completion.toggle(task, {
                        onSuccess: ({ task: done, levelUp, dayComplete }) => {
                          if (!levelUp && !dayComplete)
                            getToast({
                              type: "success",
                              message: `Квест выполнен · +${done.xpReward} XP · +${Math.floor(done.xpReward / 2)} монет`,
                            });
                          exit();
                        },
                      });
                    }}
                  />
                )}
              </QueryState>
            );
          }}
        </QueryState>
        <CompletionModal {...completion} />
      </>
    );
  }
  return (
    <div className={css.dashboard}>
      <section className={css.hero} data-testid="today-next-step">
        <h1>Сегодня</h1>
        <p className={css.subtitle}>Твой следующий шаг</p>
        <QueryState query={hero} loading={<DailyHeroSkeleton />}>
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
          <QueryState query={today} loading={<SkeletonEntry />}>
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
        {available.length ? (
          <Button
            className={css.start}
            fullWidth
            size="lg"
            isPending={completion.pending}
            data-testid="today-start-quest"
            onClick={() => setChoosing(true)}
          >
            <Icon name="play" fill="currentColor" size={17} />
            Начать квест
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
        <nav className={css.dayBar} aria-label="Дела и привычки">
          <div className={css.dayNav}>
            <Link
              to="/tasks"
              className={css.navTab}
              data-testid="today-all-tasks"
            >
              <Icon name="list-checks" size={15} />
              Все дела
            </Link>
            <span className={css.navDivider} aria-hidden="true" />
            <Link to={returnLink("/habits", "/today")} className={css.navTab}>
              <Icon name="repeat" size={15} />
              Привычки
            </Link>
          </div>
        </nav>
      </div>
      {choosing && user && (
        <FocusSetup
          tasks={available}
          onClose={() => setChoosing(false)}
          onStart={(taskId, minutes) => {
            const duration = minutes * 60;
            const session: FocusSession = {
              userId: user.id,
              taskId,
              date,
              duration,
              endAt: Date.now() + duration * 1000,
            };
            setChoosing(false);
            navigate("/today?focus=1", { state: { focus: session } });
          }}
        />
      )}
      <SoftReturn />
      <CompletionModal {...completion} />
    </div>
  );
}
