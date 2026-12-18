import {
  Component,
  createContext,
  lazy,
  Suspense,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { portraits } from "@/entities/mascot";
import type { THeroId } from "@/shared/api";
import css from "./HeroModel.module.css";

const Viewer = lazy(() => import("./HeroViewer"));

const names: Record<THeroId, string> = {
  NOIR: "Нуар",
  ZEFIR: "Зефир",
  OWL: "Сова",
};

type ModelProps = {
  id: THeroId;
  compact?: { loading: ReactNode; fallback: ReactNode };
  blocked?: boolean;
  tired?: boolean;
  focus?: "reading" | "finished";
};

type Stage = {
  container: HTMLDivElement;
  update: (props: ModelProps) => void;
  pause: () => void;
};
const StageContext = createContext<Stage | null>(null);

// Один портал сохраняет Canvas, текстуры и микшер при смене вкладки.
// Страницы меняют только место для него и параметры отображения.
export function HeroStage({ children }: { children: ReactNode }) {
  const [model, update] = useState<ModelProps>();
  const [stage] = useState<Stage>(() => {
    const container = document.createElement("div");
    container.style.display = "contents";
    return {
      container,
      update,
      pause: () =>
        update((current) => current && { ...current, blocked: true }),
    };
  });
  return (
    <StageContext.Provider value={stage}>
      {children}
      {model &&
        createPortal(
          <ModelBoundary key={model.id} {...model} />,
          stage.container,
        )}
    </StageContext.Provider>
  );
}

export function HeroModel({ id, compact, blocked, tired, focus }: ModelProps) {
  const stage = useContext(StageContext);
  const slot = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!stage || !slot.current) return;
    slot.current.appendChild(stage.container);
    return () => {
      stage.container.remove();
      stage.pause();
    };
  }, [stage]);
  useLayoutEffect(() => {
    stage?.update({ id, compact, blocked, tired, focus });
  }, [stage, id, compact, blocked, tired, focus]);
  if (!stage)
    return (
      <ModelBoundary
        id={id}
        compact={compact}
        blocked={blocked}
        focus={focus}
        tired={tired}
      />
    );
  return <div ref={slot} style={{ display: "contents" }} />;
}

class ModelBoundary extends Component<ModelProps> {
  state = { failed: typeof WebGL2RenderingContext === "undefined" };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    const { id, compact, blocked, tired, focus } = this.props;
    if (this.state.failed)
      return (
        compact?.fallback ?? (
          <div className={css.preview}>
            <img src={portraits[id].src} alt={names[id]} />
            3D-просмотр недоступен
          </div>
        )
      );
    return (
      <Suspense
        fallback={
          compact?.loading ?? (
            <div role="status" aria-label="Загрузка 3D-модели">
              <Skeleton className={css.modelFrame} border="var(--radius-lg)" />
            </div>
          )
        }
      >
        <Viewer
          focus={focus}
          tired={tired}
          id={id}
          poster={compact?.loading}
          blocked={blocked}
        />
      </Suspense>
    );
  }
}
