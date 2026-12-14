import type { THeroId } from "@/shared/api";

/** Компонент героя для 3D-сцен: параметры камеры, света и посадки модели. */
export interface SceneFit {
  /** Подсветка сцены (toneMappingExposure). */
  exposure: number;
  /** Масштаб модели. */
  scale: number;
  /** Смещение модели по Y. */
  offsetY: number;
  /** Название для скринридера. */
  title: (id: THeroId) => string;
}

/** Нуар и Сова — похожие пропорции, Зефир ниже и уже. */
export const sceneFits: Record<THeroId, SceneFit> = {
  NOIR: {
    exposure: 2.25,
    scale: 1.06,
    offsetY: -0.48,
    title: () => "Нуар в 3D",
  },
  ZEFIR: {
    exposure: 1,
    scale: 0.54,
    offsetY: -0.5,
    title: () => "Зефир в 3D",
  },
  OWL: {
    exposure: 2.25,
    scale: 0.86,
    offsetY: -0.5,
    title: () => "Сова в 3D",
  },
};