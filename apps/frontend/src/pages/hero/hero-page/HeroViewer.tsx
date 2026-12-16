import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@repo/ui/atoms/button";
import { Spinner } from "@repo/ui/atoms/spinner";
import { Scene } from "@repo/ui/organisms/scene";
import { models, sceneFits } from "@/entities/mascot";
import type { THeroId } from "@/shared/api";
import css from "./HeroModel.module.css";

/** Постоянная спокойная анимация без переключения клипов. */
export default function HeroViewer({ id }: { id: THeroId }) {
  const fit = sceneFits[id];
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [visible, setVisible] = useState(true);
  const viewer = useRef<HTMLElement>(null);
  const onModelReady = useCallback(() => setReady(true), []);

  useEffect(() => {
    const node = viewer.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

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
        defaultAnimationPrefix="1. Idle "
        hideAnimationSelect
        paused={paused || !visible}
        onModelReady={onModelReady}
        data-testid="hero-model-scene"
        aria-label={title}
      />
      {!ready && (
        <div className={css.loader}>
          <Spinner label="Загрузка 3D-модели" />
        </div>
      )}
      <div className={css.controls}>
        <strong>{title}</strong>
        <Button
          size="sm"
          variant="secondary"
          disabled={!ready}
          onClick={() => setPaused((current) => !current)}
        >
          {paused ? "Запуск" : "Пауза"}
        </Button>
      </div>
    </section>
  );
}
