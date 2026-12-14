import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@repo/ui/atoms/button";
import { Select } from "@repo/ui/atoms/select";
import { Spinner } from "@repo/ui/atoms/spinner";
import { Scene } from "@repo/ui/organisms/scene";
import { models, sceneFits } from "@/entities/mascot";
import type { THeroId } from "@/shared/api";
import css from "./HeroModel.module.css";

/**
 * Имена клипов в GLB длинные («1. Idle (Покой / Ожидание)…»),
 * поэтому сопоставляем их по префиксу «N. Название».
 */
const clipLabels: Record<string, string> = {
  Idle: "Покой",
  IdleBlink: "Моргание",
  IdleFidget: "Зевок",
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
const loops = new Set(["Idle", "IdleBlink", "FocusMode", "SadTired"]);
const afkDelay = 60000;

/** «4. TouchReaction (…» -> TouchReaction; null — клип не опознан. */
function clipKey(name: string): string | null {
  const match = name.match(/^\d+\.\s*(\w+)/);
  return match && match[1] in clipLabels ? match[1] : null;
}

function clipLabel(name: string): string {
  return clipKey(name) ? clipLabels[clipKey(name)!] : name;
}

export default function HeroViewer({ id }: { id: THeroId }) {
  const fit = sceneFits[id];
  const [clips, setClips] = useState<string[]>([]);
  const [animation, setAnimation] = useState<string>();
  const [paused, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [visible, setVisible] = useState(true);
  const viewer = useRef<HTMLElement>(null);
  const base = useRef("");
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
    // Слушаем только внутри карточки: window-слушатели в каждом
    // смонтированном вьювере перегружали браузер при навигации.
    const events = ["pointermove", "pointerdown", "keydown", "scroll"];
    const node = viewer.current;
    node?.addEventListener("pointermove", reset, { passive: true });
    node?.addEventListener("pointerdown", reset, { passive: true });
    node?.addEventListener("keydown", reset);
    window.addEventListener("scroll", reset, { passive: true, capture: true });
    return () => {
      window.clearTimeout(timer);
      node?.removeEventListener("pointermove", reset);
      node?.removeEventListener("pointerdown", reset);
      node?.removeEventListener("keydown", reset);
      window.removeEventListener("scroll", reset, { capture: true });
    };
  }, [running]);

  function play(name: string) {
    const key = clipKey(name) ?? name;
    if (loops.has(key)) base.current = name;
    setAnimation(name);
    setPaused(false);
  }
  const key = animation ? clipKey(animation) : null;
  const title = fit.title(id);
  return (
    <section ref={viewer} className={css.viewer} aria-label={title}>
      <Scene
        className={css.scene}
        src={models[id]}
        height="clamp(240px,76vw,320px)"
        cameraPosition={[0, 0.1, 3]}
        cameraFov={25}
        exposure={fit.exposure}
        modelScale={fit.scale}
        modelPosition={[0, fit.offsetY, 0]}
        animation={animation}
        paused={paused || !visible}
        loop={key !== null && loops.has(key)}
        animationLabel="Анимация спутника"
        onClipFinished={finished}
        onModelClick={() => {
          const touch = clips.find((clip) => clipKey(clip) === "TouchReaction");
          if (touch) play(touch);
        }}
        onModelReady={(names) => {
          setClips(names);
          const idle = names.find((clip) => clipKey(clip) === "Idle");
          if (idle) {
            base.current = idle;
            setAnimation((current) => current ?? idle);
          }
        }}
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
          aria-label="Выбор анимации спутника"
          value={animation ?? ""}
          disabled={!clips.length}
          options={clips.map((value) => ({
            value,
            label: clipLabel(value),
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