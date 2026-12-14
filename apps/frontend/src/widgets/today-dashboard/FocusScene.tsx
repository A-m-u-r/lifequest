import { useCallback, useState } from "react";
import { Scene } from "@repo/ui/organisms/scene";
import { models } from "@/entities/mascot";
import css from "./Focus.module.css";

export default function FocusScene({
  id,
  finished,
  poster,
}: {
  id: "NOIR" | "ZEFIR";
  finished: boolean;
  poster: React.ReactNode;
}) {
  const [ready, setReady] = useState(false);
  const [celebrated, setCelebrated] = useState(false);
  const loaded = useCallback(() => setReady(true), []);
  const onFinish = useCallback(() => setCelebrated(true), []);
  const dragon = id === "ZEFIR";
  return (
    <>
      {!ready && poster}
      <Scene
        src={models[id]}
        height="100%"
        className={css.scene}
        cameraPosition={[0, 0.1, 3]}
        cameraFov={25}
        exposure={dragon ? 1 : 2.25}
        modelScale={dragon ? 0.54 : 1.06}
        modelPosition={[0, -0.48, 0]}
        animation={
          !finished ? "FocusMode" : celebrated ? "Idle" : "FocusComplete"
        }
        loop={!finished || celebrated}
        onModelReady={loaded}
        onClipFinished={onFinish}
        aria-label={finished ? "Фокус завершён" : "Спутник читает книгу"}
      />
    </>
  );
}
