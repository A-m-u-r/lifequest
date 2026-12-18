import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Spinner } from "@repo/ui/atoms/spinner";
import { Scene } from "@repo/ui/organisms/scene";
import { takeReaction } from "@/entities/hero";
import { models, sceneFits } from "@/entities/mascot";
import type { THeroId } from "@/shared/api";
import { useHeroRotation } from "./useHeroRotation";
import css from "./HeroModel.module.css";

const motionQuery = "(prefers-reduced-motion: reduce)";

// В GLB после названия действия идут локализованная подпись и служебный текст.
function clip(names: string[], action: string) {
  return names.find((name) => name.includes(`. ${action} `));
}

export default function HeroViewer({ id }: { id: THeroId }) {
  const fit = sceneFits[id];
  const rotation = useHeroRotation();
  const client = useQueryClient();
  const [idle, setIdle] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [touch, setTouch] = useState<string>();
  const [reaction, setReaction] = useState<string>();
  const [reduced, setReduced] = useState(
    () => window.matchMedia(motionQuery).matches,
  );
  const [visible, setVisible] = useState(true);
  const viewer = useRef<HTMLElement>(null);
  const canPet = touch && !reduced;

  const onModelReady = useCallback(
    (names: string[]) => {
      const rest = clip(names, "Idle") ?? names[0];
      const blink = clip(names, "IdleBlink");
      const fidget = clip(names, "IdleFidget");
      setIdle(blink && fidget ? [rest, blink, rest, fidget] : [rest]);
      setTouch(clip(names, "TouchReaction"));
      const event = takeReaction(client);
      if (event) setReaction(clip(names, event));
    },
    [client],
  );

  const onClipFinished = useCallback(() => {
    if (reaction) {
      setReaction(undefined);
      setIndex(0);
    } else {
      setIndex((previous) => (previous + 1) % idle.length);
    }
  }, [idle.length, reaction]);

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

  return (
    <section ref={viewer} className={css.viewer} aria-label={fit.title(id)}>
      <Scene
        className={css.scene}
        src={models[id]}
        height="clamp(240px,76vw,320px)"
        cameraPosition={[0, 0.1, 3]}
        cameraFov={25}
        exposure={fit.exposure}
        modelScale={fit.scale}
        modelRotation={[0, rotation.angle, 0]}
        modelPosition={[0, fit.offsetY, 0]}
        defaultAnimationPrefix="1. Idle "
        animation={reduced ? idle[0] : (reaction ?? idle[index])}
        blendSeconds={reduced ? 0 : 0.3}
        loop={!reaction && idle.length <= 1}
        onClipFinished={onClipFinished}
        hideAnimationSelect
        paused={reduced || !visible}
        onModelReady={onModelReady}
        data-testid="hero-model-scene"
      />
      {!idle.length && (
        <div className={css.loader}>
          <Spinner label="Загрузка 3D-модели" />
        </div>
      )}
      {idle.length > 0 && (
        <button
          type="button"
          className={css.touch}
          aria-label={canPet ? "Погладить спутника" : "Повернуть спутника"}
          aria-description="Перетащите влево или вправо либо используйте стрелки. Home — вернуть лицом вперёд."
          {...rotation.handlers}
          onClick={(event) => {
            if (event.detail && rotation.moved.current) return;
            if (canPet) setReaction(touch);
            else rotation.turnRight();
          }}
        />
      )}
    </section>
  );
}
