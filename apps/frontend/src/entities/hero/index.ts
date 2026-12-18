import { queryOptions } from "@tanstack/react-query";
import { heroService } from "@/shared/api";
export type { Hero, THeroId } from "@/shared/api";

export const heroQuery = queryOptions({
  queryKey: ["hero"],
  queryFn: heroService.me,
});
export { HeroModel, HeroStage } from "./ui/model/HeroModel";
export { HeroProgress } from "./ui/HeroProgress";
export { rememberReaction, takeReaction } from "./reaction";
export { ActiveHeroPortrait } from "./ui/ActiveHeroPortrait";
export { HeroProfileSkeleton } from "./ui/HeroProfileSkeleton";
