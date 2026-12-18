import { useQuery } from "@tanstack/react-query";
import { Link, useMatch, useNavigate } from "react-router";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { Icon } from "@repo/ui/atoms/icon";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import { Chip } from "@repo/ui/atoms/chip";
import { Button } from "@repo/ui/atoms/button";
import { Modal } from "@repo/ui/organisms/modal";
import { useDisclosure } from "@repo/ui/hooks/use-disclosure";
import { ActiveHeroPortrait } from "@/entities/hero";
import { localDate } from "@/shared/lib/calendar";
import { spheresQuery } from "@/entities/catalog";
import { goalsQuery } from "@/entities/goal";
import type { Goal } from "@/entities/goal";
import { GoalForm } from "@/features/goal-editor";
import { StreakActions } from "@/features/streak-actions";
import { QueryState, SkeletonCard } from "@/shared/ui/query-state";
import { CardArrow, Panel, Screen, screenCss } from "@/shared/ui/screen";
import { GoalsIntro } from "./GoalsIntro";
import css from "./GoalsPage.module.css";

/** Цвет прогресса зависит от того, насколько приближается цель. */
function progressColor(progress: number) {
  if (progress >= 100) return "success" as const;
  if (progress >= 50) return "primary" as const;
  return "warning" as const;
}

function daysLeft(deadline: string) {
  const today = new Date(`${localDate()}T12:00:00`);
  const end = new Date(`${deadline}T12:00:00`);
  return Math.ceil((end.getTime() - today.getTime()) / 86_400_000);
}

function GoalCard({
  goal,
  sphereLoading,
  sphereName,
  sphereIcon,
}: {
  goal: Goal;
  sphereLoading: boolean;
  sphereName?: string;
  sphereIcon?: string;
}) {
  const left = goal.deadline ? daysLeft(goal.deadline) : undefined;
  const urgent = left !== undefined && left <= 3 && goal.progress < 100;
  return (
    <Link to={`/goals/${encodeURIComponent(goal.id)}`} className={css.goal}>
      <div className={css.head}>
        {sphereLoading ? (
          <Skeleton width="32%" height={16} />
        ) : (
          <span className={css.sphere}>
            {sphereIcon && <Icon name={sphereIcon} size={16} />}
            {sphereName ?? "Без сферы"}
          </span>
        )}
        <div className={css.status}>
          {goal.progress >= 100 ? (
            <Chip kind="status" status="completed">
              Цель взята
            </Chip>
          ) : (
            <Chip kind="status" tone={urgent ? "error" : "info"}>
              {left === undefined
                ? "Без срока"
                : left >= 0
                  ? `осталось ${left} дн.`
                  : "срок вышел"}
            </Chip>
          )}
          <CardArrow />
        </div>
      </div>
      <h2 className={css.title}>{goal.title}</h2>
      {goal.steps.length ? (
        <div className={css.progressRow}>
          <ProgressBar
            value={goal.progress}
            color={progressColor(goal.progress)}
            aria-label={`Прогресс: ${goal.title}`}
          />
          <b>{goal.progress}%</b>
        </div>
      ) : (
        <p className={screenCss.muted}>
          Составь план, чтобы отслеживать прогресс
        </p>
      )}
      {goal.grandReward && (
        <p className={css.reward}>
          <Icon name="gift" size={14} />
          {goal.grandReward}
        </p>
      )}
    </Link>
  );
}

function GoalArt() {
  return (
    <span className={css.art} aria-hidden="true">
      <ActiveHeroPortrait />
    </span>
  );
}

/** Цели по жизненным сферам и настройки ритма. */
export default function GoalsPage() {
  const dialog = useDisclosure();
  const direct = Boolean(useMatch("/goals/new"));
  const navigate = useNavigate();
  const goals = useQuery(goalsQuery);
  const spheres = useQuery(spheresQuery);
  return (
    <Screen>
      <GoalsIntro>
        <Button
          size="sm"
          onClick={dialog.onOpen}
          data-testid="goal-create-button"
        >
          <Icon name="plus" />
          Новая цель
        </Button>
      </GoalsIntro>
      <div className={css.list}>
        <QueryState
          query={goals}
          loading={<SkeletonCard label="Загружаем цели…" />}
        >
          {(items) =>
            items.length ? (
              items.map((goal) => {
                const sphere = spheres.data?.find(
                  ({ id }) => id === goal.sphereId,
                );
                return (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    sphereLoading={Boolean(goal.sphereId) && spheres.isPending}
                    sphereName={sphere?.name}
                    sphereIcon={sphere?.icon}
                  />
                );
              })
            ) : (
              <Panel>
                <div className={css.empty} data-testid="goals-empty-state">
                  <GoalArt />
                  <h2>Пока нет целей</h2>
                  <p>Опиши цель, а ИИ предложит этапы и подходящие действия.</p>
                </div>
              </Panel>
            )
          }
        </QueryState>
        <StreakActions />
      </div>
      <Modal
        className={css.dialog}
        title={
          <span className={css.modalTitle}>
            <GoalArt />
            Новая цель
          </span>
        }
        isOpen={direct || dialog.isOpen}
        onClose={
          direct ? () => navigate("/goals", { replace: true }) : dialog.onClose
        }
      >
        <Modal.Body className={css.body}>
          {(direct || dialog.isOpen) && (
            <GoalForm
              onSaved={(id) =>
                navigate(`/goals/${encodeURIComponent(id)}`, {
                  replace: direct,
                  state: { savedGoal: true },
                })
              }
            />
          )}
        </Modal.Body>
      </Modal>
    </Screen>
  );
}
