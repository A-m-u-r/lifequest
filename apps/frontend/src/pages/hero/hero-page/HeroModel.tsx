import { Component, lazy, Suspense } from "react";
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

export class HeroModel extends Component<{ id: THeroId }> {
  state = { failed: typeof WebGL2RenderingContext === "undefined" };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    const { id } = this.props;
    if (this.state.failed)
      return (
        <div className={css.preview}>
          <img src={portraits[id].src} alt={names[id]} />
          3D-просмотр недоступен
        </div>
      );
    return (
      <Suspense
        fallback={
          <div className={css.preview}>
            <Spinner label="Загрузка 3D-модели" />
          </div>
        }
      >
        <Viewer id={id} />
      </Suspense>
    );
  }
}
