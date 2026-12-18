import { Component, lazy, Suspense, type ReactNode } from "react";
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

export class HeroModel extends Component<{
  id: THeroId;
  poster?: ReactNode;
  blocked?: boolean;
}> {
  state = { failed: typeof WebGL2RenderingContext === "undefined" };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    const { id, poster, blocked } = this.props;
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
        <Viewer id={id} poster={poster} blocked={blocked} />
      </Suspense>
    );
  }
}
