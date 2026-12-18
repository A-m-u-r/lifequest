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

/** При FOV 25° все трое в покое занимают около 75% высоты кадра. */
export const sceneFits: Record<THeroId, SceneFit> = {
  NOIR: {
    exposure: 2.25,
    scale: 0.97,
    offsetY: -0.49,
    title: () => "Нуар в 3D",
  },
  ZEFIR: {
    exposure: 1,
    scale: 0.98,
    offsetY: -0.49,
    title: () => "Зефир в 3D",
  },
  OWL: {
    exposure: 2.25,
    scale: 0.96,
    offsetY: -0.49,
    title: () => "Сова в 3D",
  },
};
