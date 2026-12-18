import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { Scene } from "@repo/ui/organisms/scene";
import { takeReaction, usePendingReaction } from "../../reaction";
import { models, sceneFits } from "@/entities/mascot";
import type { THeroId } from "@/shared/api";
import { useHeroRotation } from "./useHeroRotation";
import css from "./HeroModel.module.css";

const motionQuery = "(prefers-reduced-motion: reduce)";

// В GLB после названия действия идут локализованная подпись и служебный текст.
function clip(names: string[], action: string) {
  return names.find((name) => name.includes(`. ${action} `));
}

export default function HeroViewer({
  id,
  poster,
  blocked = false,
  tired = false,
  focus,
}: {
  id: THeroId;
  poster?: ReactNode;
  blocked?: boolean;
  tired?: boolean;
  focus?: "reading" | "finished";
}) {
  const fit = sceneFits[id];
  const rotation = useHeroRotation();
  const client = useQueryClient();
  const pending = usePendingReaction();
  const [drawn, setDrawn] = useState(false);
  const [clips, setClips] = useState<string[]>([]);
  const idle = clip(clips, "Idle") ?? clips[0];
  const touch = clip(clips, "TouchReaction");
  const [reaction, setReaction] = useState<string>();
  const [reduced, setReduced] = useState(
    () => window.matchMedia(motionQuery).matches,
  );
  const [visible, setVisible] = useState(true);
  const viewer = useRef<HTMLElement>(null);
  const canPet = touch && !reduced;

  // После загрузки GLB даём WebGL отрисовать первый кадр под заглушкой.
  useEffect(() => {
    if (!clips.length) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setDrawn(true));
    });
    return () => cancelAnimationFrame(frame);
  }, [clips]);

  useEffect(() => {
    if (focus || !pending || !clips.length || blocked || !visible) return;
    const next = clip(clips, pending);
    if (next && next === reaction) return;
    if (takeReaction(client) && !reduced) setReaction(next);
  }, [blocked, client, clips, focus, pending, reaction, reduced, visible]);

  useEffect(() => {
    const media = window.matchMedia(motionQuery);
    const update = () => setReduced(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const node = viewer.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const blink = clip(clips, "IdleBlink");
  const fidget = clip(clips, "IdleFidget");
  const rest = tired ? (clip(clips, "SadTired") ?? idle) : idle;
  const paused = blocked || reduced || !visible;
  const resting = !focus && !paused && rest === idle && !reaction;

  useEffect(() => {
    if (!resting || !blink) return;
    const timer = window.setTimeout(
      () => setReaction(blink),
      3000 + Math.random() * 2000,
    );
    return () => window.clearTimeout(timer);
  }, [resting, blink]);

  // Моргание не считается активностью и не сбрасывает ожидание разминки.
  const waiting =
    resting || (!focus && !paused && reaction === blink && rest === idle);
  useEffect(() => {
    if (!waiting || !fidget) return;
    let timer: number;
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setReaction(fidget), 60_000);
    };
    reset();
    const events = ["pointerdown", "pointermove", "keydown", "scroll"];
    for (const name of events) window.addEventListener(name, reset, true);
    return () => {
      window.clearTimeout(timer);
      for (const name of events) window.removeEventListener(name, reset, true);
    };
  }, [waiting, fidget]);

  const [celebrated, setCelebrated] = useState(false);
  useEffect(() => {
    if (focus !== "finished") setCelebrated(false);
    if (focus) setReaction(undefined);
  }, [focus]);
  const complete =
    focus === "finished" && !celebrated && clip(clips, "FocusComplete");
  const animation = reduced
    ? idle
    : focus === "reading"
      ? (clip(clips, "FocusMode") ?? idle)
      : focus
        ? complete || idle
        : (reaction ?? rest);
  return (
    <section
      ref={viewer}
      className={css.viewer}
      data-compact={Boolean(poster)}
      aria-label={
        focus === "reading"
          ? "Спутник читает книгу"
          : focus
            ? "Фокус завершён"
            : fit.title(id)
      }
    >
      <Scene
        className={css.scene}
        style={!drawn ? { visibility: "hidden" } : undefined}
        src={models[id]}
        height="100%"
        cameraPosition={[0, 0.1, 3]}
        cameraFov={25}
        exposure={fit.exposure}
        modelScale={fit.scale}
        modelRotation={[0, focus ? 0 : rotation.angle, 0]}
        modelPosition={[0, fit.offsetY, 0]}
        defaultAnimationPrefix="1. Idle "
        animation={animation}
        blendSeconds={
          reduced
            ? 0
            : focus
              ? 0.22
              : animation === blink
                ? 0.04
                : reaction
                  ? 0.12
                  : 0.3
        }
        poseOnly={reduced}
        loop={reduced || (focus ? !complete : !reaction)}
        onClipFinished={() =>
          complete ? setCelebrated(true) : setReaction(undefined)
        }
        hideAnimationSelect
        paused={paused}
        onModelReady={setClips}
        data-testid="hero-model-scene"
        data-animation={animation?.split(" ")[1]}
      />
      {!drawn &&
        (poster ?? (
          <div
            className={css.loader}
            role="status"
            aria-label="Загрузка 3D-модели"
          >
            <Skeleton height="100%" width="100%" />
          </div>
        ))}
      {!focus && clips.length > 0 && (
        <button
          type="button"
          className={css.touch}
          aria-label={canPet ? "Погладить спутника" : "Повернуть спутника"}
          aria-description="Перетащите влево или вправо либо используйте стрелки. Home — вернуть лицом вперёд."
          {...rotation.handlers}
          onClick={(event) => {
            if (event.detail && rotation.moved.current) return;
            if (!canPet) return rotation.turnRight();
            const { left, width } = event.currentTarget.getBoundingClientRect();
            const fromLeft =
              event.detail > 0 && event.clientX < left + width / 2;
            setReaction(
              fromLeft ? (clip(clips, "TouchReactionLeft") ?? touch) : touch,
            );
          }}
        >
          {!poster && (
            <span className={css.rotationHint} aria-hidden="true">
              360°
              <svg
                width="42"
                height="16"
                viewBox="0 0 42 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 2C-5 7 8 11 21 11S47 7 37 2" />
                <path d="m17 7 5 4-5 4" />
              </svg>
            </span>
          )}
        </button>
      )}
    </section>
  );
}
