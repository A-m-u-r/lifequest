import owl from "@repo/ui/organisms/assets/owl.glb?url";
import noir from "@repo/ui/organisms/assets/nuar.glb?url";
import zefir from "@repo/ui/organisms/assets/zefir.glb?url";
import type { THeroId } from "@/shared/api";

/** GLB-модели спутников для 3D-сцен (нуар хранится как nuar.glb). */
export const models: Partial<Record<THeroId, string>> = {
  NOIR: noir,
  ZEFIR: zefir,
  OWL: owl,
};