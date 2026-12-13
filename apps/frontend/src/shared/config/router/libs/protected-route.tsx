import type { ReactNode } from "react";
import { Navigate, Outlet } from "react-router";

export interface ProtectedRouteProps {
  children?: ReactNode;
  isAllowed: boolean;
  redirectTo?: string;
}

export function ProtectedRoute({
  children,
  isAllowed,
  redirectTo = "/",
}: ProtectedRouteProps) {
  if (!isAllowed) return <Navigate replace to={redirectTo} />;
  return children ?? <Outlet />;
}
