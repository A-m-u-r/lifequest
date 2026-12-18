import { memo, useEffect, useState } from "react";
import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { ProgressCircle } from "@repo/ui/atoms/progress-circle";
import { portraits } from "@/entities/mascot";
import { HeroModel, type Hero } from "@/entities/hero";
import type { Task } from "@/entities/task";
import { FocusCompanionSkeleton, focusRing } from "./FocusSkeleton";
import css from "./Focus.module.css";

export interface FocusSession {
  userId: string;
  taskId: string;
  date: string;
  endAt: number;
  duration: number;
}

const Companion = memo(function Companion({
  hero,
  finished,
}: {
  hero: Hero;
  finished: boolean;
}) {
  const fallback = (
    <img className={css.poster} src={portraits[hero.id].src} alt={hero.name} />
  );
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return fallback;
  return (
    <HeroModel
      id={hero.id}
      focus={finished ? "finished" : "reading"}
      compact={{ loading: <FocusCompanionSkeleton />, fallback }}
    />
  );
});

function useCountdown(endAt: number) {
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Math.ceil((endAt - Date.now()) / 1000)),
  );
  useEffect(() => {
    let timer: number;
    function tick() {
      window.clearTimeout(timer);
      const ms = endAt - Date.now();
      setRemaining(Math.max(0, Math.ceil(ms / 1000)));
      if (ms > 0) timer = window.setTimeout(tick, ms % 1000 || 1000);
    }
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [endAt]);
  return remaining;
}

export function FocusTimer({
  session,
  hero,
  task,
  pending,
  onConfirm,
  onExit,
}: {
  session: FocusSession;
  hero: Hero;
  task: Task;
  pending: boolean;
  onConfirm: () => void;
  onExit: () => void;
}) {
  const seconds = useCountdown(session.endAt);
  const finished = seconds === 0;
  const clock = [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  return (
    <section className={css.focus} data-finished={finished}>
      <span className={css.badge} role="status">
        <Icon name={finished ? "check" : "timer"} size={16} />
        {finished ? "Время вышло" : "Фокус-сессия активна"}
      </span>
      <h1>{task.title}</h1>
      <p>
        {finished ? "Квест выполнен?" : hero.name + " с тобой."} Награда{" "}
        <strong>+{task.xpReward} XP</strong> и{" "}
        <b>
          +{Math.floor(task.xpReward / 2)}{" "}
          <Icon name="lq-coin" size={17} aria-label="монет" />
        </b>
      </p>
      <div className={css.center}>
        <ProgressCircle
          value={finished ? 100 : (100 * seconds) / session.duration}
          {...focusRing}
          aria-label="Осталось времени"
          aria-valuetext={clock}
        >
          <div className={css.mascot}>
            <Companion hero={hero} finished={finished} />
          </div>
        </ProgressCircle>
        <div className={css.clock} role="timer">
          {clock}
        </div>
      </div>
      <Button
        className={css.finish}
        size="lg"
        variant="success"
        fullWidth
        disabled={!finished || pending}
        isPending={pending}
        onClick={onConfirm}
      >
        <Icon name="check" size={18} />
        Завершить квест (+{task.xpReward} XP)
      </Button>
      <Button variant="ghost" size="sm" disabled={pending} onClick={onExit}>
        Выйти без награды
      </Button>
    </section>
  );
}
