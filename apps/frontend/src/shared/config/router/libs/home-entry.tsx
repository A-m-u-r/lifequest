import { Navigate } from "react-router";
import type { TRole } from "../router-configs/routes-configs";
import { roleRoutes } from "../router-configs/routes-configs";

export function HomeEntry({ role }: { role?: TRole }) {
  const firstRoute = role ? roleRoutes[role].find((route) => route.path) : null;
  return <Navigate replace to={firstRoute?.path ?? "/"} />;
}
