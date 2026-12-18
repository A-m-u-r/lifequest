import { returnLink } from "@/shared/lib/navigation";
import { useQuery } from "@tanstack/react-query";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { useState } from "react";
import { useSession } from "@/entities/auth";
import { useToast } from "@/shared/lib/contexts/toasts-context";
import { FocusSkeleton } from "./FocusSkeleton";
import { FocusSetup } from "./FocusSetup";
import { FocusTimer, type FocusSession } from "./FocusTimer";
import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import { invitations, partyQuery } from "@/entities/party";
import { ChallengeBanner } from "@/features/challenge-progress";

import type { Party } from "@/shared/api/party";
import { heroQuery } from "@/entities/hero";
import { tasksQuery, todayQuery } from "@/entities/task";
import { walletQuery } from "@/entities/wallet";
import { AddTaskButton, TaskList } from "@/features/task-editor";
import {
  CompletionModal,
  useToggleTaskDone,
} from "@/features/toggle-task-done";
import { SoftReturn } from "@/features/streak-actions";
import { localDate } from "@/shared/lib/calendar";
import { RewardProgressSkeleton, QueryState } from "@/shared/ui/query-state";
import { DailyHero } from "./DailyHero";
import { DailyHeroSkeleton, DailyTasksSkeleton } from "./TodaySkeleton";
import css from "./TodayDashboard.module.css";

function PartyLink({ data }: { data?: Party }) {
  const pending = data && invitations(data);
  const count = pending?.count ?? 0;
  const to = "/party";
  return (
    <Link
      className={css.navTab}
      to={
        pending?.challenges.length && !pending.friends.length
          ? to + "?tab=challenges"
          : to
      }
      aria-label={
        count
          ? `Друзья и челленджи, новых приглашений: ${count}`
          : "Друзья и челленджи"
      }
    >
      <Icon name="users-round" size={15} />
      <span>
        Друзья<span className={css.longLabel}> и челленджи</span>
      </span>
      {count > 0 && <b aria-hidden="true">{count > 99 ? "99+" : count}</b>}
    </Link>
  );
}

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
  const party = useQuery({ ...partyQuery, enabled: !active });
  const groups =
    party.data?.challenges.filter(
      (c) => c.accepted && c.startedOn && !c.finished,
    ) ?? [];
  const quests = useQuery(tasksQuery("quest", date));
  const hero = useQuery(heroQuery);
  const wallet = useQuery(walletQuery);
  const completion = useToggleTaskDone(date);
  const available = today.data?.items.filter(({ done }) => !done) ?? [];
  const earlier =
    quests.data?.filter(
      (task) => !task.done && task.date && task.date < date,
    ) ?? [];
  const reward = today.data?.goalOfTheWeek;
  if (location.search === "?focus=1") {
    if (!active) return <Navigate replace to="/today" />;
    const exit = () => navigate("/today", { replace: true });
    return (
      <>
        <QueryState query={today} loading={<FocusSkeleton />}>
          {({ items }) => {
            const task = items.find((item) => item.id === active.taskId);
            if (!task || (task.done && !completion.pending))
              return <Navigate replace to="/today" />;
            return (
              <QueryState query={hero} loading={<FocusSkeleton />}>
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
          {(current) => (
            <DailyHero
              hero={current}
              blocked={choosing || Boolean(completion.showModal)}
            />
          )}
        </QueryState>
      </section>
      <div className={css.plan}>
        <section className={css.quests}>
          <div className={css.heading}>
            <h2>Дела на сегодня</h2>
            {Boolean(today.data?.total) && today.data && (
              <span>
                {today.data.doneCount} из {today.data.total}
              </span>
            )}
            {Boolean(today.data?.total) && <AddTaskButton />}
          </div>
          {today.data?.dailyTarget === 1 && (
            <p>Сегодня достаточно одного дела.</p>
          )}
          <QueryState query={today} loading={<DailyTasksSkeleton />}>
            {({ items }) => (
              <TaskList
                daily
                items={items}
                toggle={completion.toggle}
                pendingIds={completion.pendingIds}
                emptyTitle={
                  groups.length
                    ? "Личных дел на сегодня пока нет"
                    : "Пока нет дел на сегодня"
                }
                emptyText="Запланируй дело на сегодня. Привычки появятся здесь в выбранные дни."
                emptyAction={
                  <div className={css.emptyActions}>
                    <AddTaskButton label="Добавить дело" />
                  </div>
                }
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
          Boolean(today.data?.total) &&
          groups.every((c) => c.done) && (
            <p className={css.message}>Все дела на сегодня выполнены.</p>
          )
        )}
        {groups.map((group) => (
          <ChallengeBanner key={group.id} group={group} from="/today" />
        ))}
        {earlier.length > 0 && (
          <section className={css.quests} aria-labelledby="earlier-tasks-title">
            <div className={css.heading}>
              <h2 id="earlier-tasks-title">Запланировано раньше</h2>
              <span>{earlier.length}</span>
            </div>
            <p className={css.earlierHint}>
              Дела за прошлые дни, которые ещё можно выполнить.
            </p>
            <TaskList
              items={earlier}
              toggle={completion.toggle}
              pendingIds={completion.pendingIds}
              showDates
              cardReturnTo="/today"
            />
          </section>
        )}
        {reward && (
          <QueryState
            query={wallet}
            loading={
              <div className={css.reward}>
                <RewardProgressSkeleton />
              </div>
            }
          >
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
        <nav className={css.dayBar} aria-label="Быстрые ссылки">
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
          <div className={css.dayNav}>
            <PartyLink data={party.data} />
          </div>
        </nav>
      </div>
      {user && (
        <FocusSetup
          isOpen={choosing}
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
