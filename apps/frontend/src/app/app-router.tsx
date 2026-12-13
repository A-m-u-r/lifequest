import { Suspense, type ReactNode } from "react";
import { BrowserRouter, Route, Routes } from "react-router";
import {
  ProtectedRoute,
  publicRoutes,
  renderRoutes,
  roleRoutes,
  type TRole,
} from "@/shared/config/router";
import { ForbiddenPage, NotFoundPage } from "@/pages/errors";

export interface AppRouterProps {
  role?: TRole;
  fallback?: ReactNode;
}

export function AppRouter({ role, fallback = null }: AppRouterProps) {
  return (
    <BrowserRouter>
      <Suspense fallback={fallback}>
        <Routes>
          {renderRoutes(publicRoutes)}
          <Route element={<ProtectedRoute isAllowed={Boolean(role)} />}>
            {role ? renderRoutes(roleRoutes[role]) : null}
          </Route>
          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
