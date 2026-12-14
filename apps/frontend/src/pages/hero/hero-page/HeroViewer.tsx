import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@repo/ui/atoms/button";
import { Select } from "@repo/ui/atoms/select";
import { Spinner } from "@repo/ui/atoms/spinner";
import { Scene } from "@repo/ui/organisms/scene";
import { models } from "@/entities/mascot";
import css from "./HeroModel.module.css";

const labels: Record<string, string> = {
  "idle.001": "Покой (оригинал)",
  "walk.001": "Прогулка",
  "dance_05.001": "Танец",
  "wait.001": "Ожидание",
  "front_kick_02.001": "Удар лапой",
  Workout: "Тренировка · 13 с",
  Idle: "В покое",
  IdleBlink: "Моргание",
  IdleFidget: "Разминка",
  TouchReaction: "Погладить",
  TaskSuccess: "Задача выполнена",
  StreakReward: "Награда за серию",
  LevelUp: "Новый уровень",
  FocusMode: "Чтение",
  FocusComplete: "Завершение чтения",
  InspectGear: "Осмотр",
  BuySuccess: "Аплодисменты",
  SadTired: "Усталость",
};
const loops = new Set([
  "Idle",
  "FocusMode",
  "SadTired",
  "idle.001",
  "walk.001",
  "dance_05.001",
  "wait.001",
  "front_kick_02.001",
]);
const afkDelay = 60000;

// Camera cuts follow the clip clock, including pauses.
function workoutView(t: number): [number, number, number] {
  if (t < 2) return [0.26, 1.08, 0];
  if (t < 4) return [0.21, Math.PI - 0.22, 0];
  if (t < 6) return [0.12, 0.76, 0];
  if (t < 8) return [0.06, Math.PI / 2, 0];
  if (t < 12) return [0.05, 1.16, 0];
  return [0.03, 0, 0];
}

export default function HeroViewer({ id }: { id: "NOIR" | "ZEFIR" }) {
  const dragon = id === "ZEFIR";
  const [clips, setClips] = useState<string[]>([]);
  const [animation, setAnimation] = useState("Idle");
  const [paused, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [visible, setVisible] = useState(true);
  const viewer = useRef<HTMLElement>(null);
  const base = useRef("Idle");
  const finished = useCallback(() => setAnimation(base.current), []);
  const running = !paused && visible && clips.length > 0;
  useEffect(() => {
    const node = viewer.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!running || animation !== "Idle") return;
    const timer = window.setTimeout(
      () => setAnimation("IdleBlink"),
      3000 + Math.random() * 2000,
    );
    return () => window.clearTimeout(timer);
  }, [animation, running]);
  useEffect(() => {
    if (!running) return;
    let timer: number;
    function reset() {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setAnimation((current) =>
          current === "Idle" || current === "IdleBlink"
            ? "IdleFidget"
            : current,
        );
        reset();
      }, afkDelay);
    }
    reset();
    const events = ["pointermove", "pointerdown", "keydown", "scroll"];
    events.forEach((name) => window.addEventListener(name, reset));
    return () => {
      window.clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, reset));
    };
  }, [running]);
  function play(name: string) {
    if (loops.has(name)) base.current = name;
    setAnimation(name);
    setPaused(false);
  }
  const kick = animation === "front_kick_02.001";
  const walk = animation === "walk.001";
  const title = dragon ? "Зефир в 3D" : "Нуар в 3D";
  return (
    <section ref={viewer} className={css.viewer} aria-label={title}>
      <Scene
        className={css.scene}
        src={models[id]}
        height="clamp(240px,76vw,320px)"
        cameraPosition={[0, 0.1, 3]}
        cameraFov={25}
        exposure={dragon ? 1 : 2.25}
        modelScale={dragon ? 0.5 : kick || walk ? 0.9 : 1}
        modelPosition={
          dragon
            ? [0, -0.5, 0]
            : kick
              ? [0.12, -0.39, 0]
              : [0, walk ? -0.41 : -0.48, 0]
        }
        rotationAtTime={animation === "Workout" ? workoutView : undefined}
        animation={animation}
        paused={paused || !visible}
        loop={loops.has(animation)}
        onClipFinished={finished}
        onModelClick={() => play("TouchReaction")}
        onModelReady={setClips}
        data-testid="hero-model-scene"
        aria-label={title}
      />
      {!clips.length && (
        <div className={css.loader}>
          <Spinner label="Загрузка 3D-модели" />
        </div>
      )}
      <div className={css.controls}>
        <strong>{title}</strong>
        <Select
          aria-label="Анимация спутника"
          value={animation}
          disabled={!clips.length}
          options={clips.map((value) => ({
            value,
            label: labels[value] ?? value,
          }))}
          onChange={(e) => play(e.target.value)}
        />
        <Button
          size="sm"
          variant="secondary"
          disabled={!clips.length}
          onClick={() => setPaused(!paused)}
        >
          {paused ? "Запуск" : "Пауза"}
        </Button>
      </div>
    </section>
  );
}
