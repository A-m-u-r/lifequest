import type { TRole } from "./routes-configs";

/** Стартовый экран для каждой роли. */
export const roleHomePath: Record<TRole, string> = {
  USER_FREE: "/today",
  USER_PRO: "/today",
};
