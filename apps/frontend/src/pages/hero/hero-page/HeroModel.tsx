import { Component, lazy, Suspense } from "react";
import { Spinner } from "@repo/ui/atoms/spinner";
import { portraits } from "@/entities/mascot";
import css from "./HeroModel.module.css";

const Viewer = lazy(() => import("./HeroViewer"));

export class HeroModel extends Component<{ id: "NOIR" | "ZEFIR" }> {
  state = { failed: typeof WebGL2RenderingContext === "undefined" };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    const { id } = this.props;
    if (this.state.failed)
      return (
        <div className={css.preview}>
          <img src={portraits[id].src} alt={id === "NOIR" ? "Нуар" : "Зефир"} />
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
