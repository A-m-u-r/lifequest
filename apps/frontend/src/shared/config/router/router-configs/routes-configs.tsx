import type { ReactNode } from "react";
import { publicRoutes, userFreeRoutes, userProRoutes } from "./routes-data";

export type TRouterNode = {
  path?: string;
  element: ReactNode;
  children?: TRouterNode[];
};

export type TRole = "USER_FREE" | "USER_PRO";

export { publicRoutes };

export const roleRoutes: Record<TRole, readonly TRouterNode[]> = {
  USER_FREE: userFreeRoutes,
  USER_PRO: userProRoutes,
};
