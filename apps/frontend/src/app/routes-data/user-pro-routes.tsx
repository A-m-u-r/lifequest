import { SoonPage } from "@/pages/backlog/soon-page";
import type { TRouterNode } from "@/shared/config/router";
import { proPaths } from "@/shared/lib/navigation";

export const userProRoutesFullPaths = proPaths;
export const userProRoutes: readonly TRouterNode[] = Object.values(
  proPaths,
).map((path) => ({
  path,
  element: <SoonPage />,
}));
