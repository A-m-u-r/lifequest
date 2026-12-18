import { noir } from "./noir";
import owl from "./owl.svg?inline";
import zefir from "./zefir.svg?inline";
import type { THeroId } from "@/shared/api";

export const noirPortrait = noir;
export const owlPortrait = owl;
export const zefirPortrait = zefir;

/** Портреты спутников и их роль (характер одним словом). */
export const portraits: Record<THeroId, { src: string; trait: string }> = {
  NOIR: { src: noir, trait: "Концентрация" },
  OWL: { src: owl, trait: "Планирование" },
  ZEFIR: { src: zefir, trait: "Мотивация" },
};
