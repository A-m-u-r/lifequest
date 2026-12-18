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
import { Spinner } from "@repo/ui/atoms/spinner";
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
  poster?: ReactNode;
  blocked?: boolean;
  tired?: boolean;
};

type Stage = {
  container: HTMLDivElement;
  update: (props: ModelProps) => void;
};
const StageContext = createContext<Stage | null>(null);

// Один портал сохраняет Canvas, текстуры и микшер при смене вкладки.
// Страницы меняют только место для него и параметры отображения.
export function HeroStage({ children }: { children: ReactNode }) {
  const [model, update] = useState<ModelProps>();
  const [stage] = useState<Stage>(() => {
    const container = document.createElement("div");
    container.style.display = "contents";
    return { container, update };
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

export function HeroModel({ id, poster, blocked, tired }: ModelProps) {
  const stage = useContext(StageContext);
  const slot = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!stage || !slot.current) return;
    slot.current.appendChild(stage.container);
    return () => {
      stage.container.remove();
      stage.update({ id, blocked: true });
    };
  }, [stage, id]);
  useLayoutEffect(() => {
    stage?.update({ id, poster, blocked, tired });
  }, [stage, id, poster, blocked, tired]);
  if (!stage)
    return (
      <ModelBoundary id={id} poster={poster} blocked={blocked} tired={tired} />
    );
  return <div ref={slot} style={{ display: "contents" }} />;
}

class ModelBoundary extends Component<ModelProps> {
  state = { failed: typeof WebGL2RenderingContext === "undefined" };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    const { id, poster, blocked, tired } = this.props;
    if (this.state.failed)
      return (
        poster ?? (
          <div className={css.preview}>
            <img src={portraits[id].src} alt={names[id]} />
            3D-просмотр недоступен
          </div>
        )
      );
    return (
      <Suspense
        fallback={
          poster ?? (
            <div className={css.preview}>
              <Spinner label="Загрузка 3D-модели" />
            </div>
          )
        }
      >
        <Viewer tired={tired} id={id} poster={poster} blocked={blocked} />
      </Suspense>
    );
  }
}
