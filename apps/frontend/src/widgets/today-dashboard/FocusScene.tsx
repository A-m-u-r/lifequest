import { useCallback, useMemo, useState } from "react";
import { Scene } from "@repo/ui/organisms/scene";
import { models, sceneFits } from "@/entities/mascot";
import type { THeroId } from "@/shared/api";
import css from "./Focus.module.css";

/** Имена клипов длинные — ищем клип чтения по названию действия. */
function focusClip(names: string[], action: "FocusMode" | "FocusComplete") {
  return names.find((name) => name.includes(action)) ?? null;
}

export default function FocusScene({
  id,
  finished,
  poster,
}: {
  id: THeroId;
  finished: boolean;
  poster: React.ReactNode;
}) {
  const [clips, setClips] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [celebrated, setCelebrated] = useState(false);
  const fit = sceneFits[id];
  const loaded = useCallback(() => setReady(true), []);
  const onFinish = useCallback(() => setCelebrated(true), []);
  // У Нуара нет клипа чтения — в фокусе он просто в покое.
  const reading = useMemo(() => focusClip(clips, "FocusMode"), [clips]);
  const completing = useMemo(
    () => focusClip(clips, "FocusComplete"),
    [clips],
  );
  return (
    <>
      {!ready && poster}
      <Scene
        src={models[id]}
        height="100%"
        className={css.scene}
        hideAnimationSelect
        cameraPosition={[0, 0.1, 3]}
        cameraFov={25}
        exposure={fit.exposure}
        modelScale={fit.scale}
        modelPosition={[0, fit.offsetY, 0]}
        animation={
          !finished
            ? (reading ?? undefined)
            : celebrated
              ? (reading ?? undefined)
              : (completing ?? undefined)
        }
        loop={!finished || celebrated}
        onModelReady={(names) => {
          setClips(names);
          loaded();
        }}
        onClipFinished={onFinish}
        aria-label={finished ? "Фокус завершён" : "Спутник читает книгу"}
      />
    </>
  );
}