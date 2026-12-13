import type { ReactNode } from "react";

export type TRouterNode = {
  path?: string;
  element: ReactNode;
  children?: readonly TRouterNode[];
};

export type { TRole } from "@/shared/api/contracts";
