import { Suspense } from "react";
import type { ReactNode } from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router";
import { HeroStage } from "@/entities/hero";
import { useSession } from "@/entities/auth";
import { onboardingStep } from "@/features/onboarding-draft";
import { ForbiddenPage, NotFoundPage } from "@/pages/errors";
import { SettingsPage } from "@/pages/settings/settings-page";
import { can } from "@/shared/config/can";
import {
  HomeEntry,
  ProtectedRoute,
  renderRoutes,
} from "@/shared/config/router";
import { destinationLink, safeDestination } from "@/shared/lib/navigation";
import { QueryState } from "@/shared/ui/query-state";
import { AppLayout } from "./layouts/app-layout";
import { AppLoader } from "./providers/app-loader";
import { publicRoutes, userFreeRoutes, userProRoutes } from "./routes-data";

function Entry() {
  const session = useSession();
  if (session.isPending) return <AppLoader />;
  return <HomeEntry role={session.data?.role} />;
}

function WorkspaceGate() {
  const { pathname, search, hash } = useLocation();
  const session = useSession();
  const destination = pathname + search + hash;
  return (
    <QueryState query={session} loading={<AppLoader />}>
      {(user) => {
        if (!user)
          return (
            <ProtectedRoute
              isAllowed={false}
              redirectTo={destinationLink("/welcome", destination)}
            />
          );
        if (!can(user.role, "view", "workspace"))
          return <Navigate replace to="/403" />;
        if (!user.onboardingCompleted)
          return (
            <Navigate
              replace
              to={destinationLink(onboardingStep(), destination)}
            />
          );
        return <ProtectedRoute isAllowed />;
      }}
    </QueryState>
  );
}

function ProGate() {
  const { pathname, search } = useLocation();
  const session = useSession();
  if (session.data && can(session.data.role, "view", "pro")) return <Outlet />;
  const params = new URLSearchParams({
    returnTo: safeDestination(pathname + search),
  });
  return <Navigate replace to={`/pro?${params}`} />;
}

function GeneralSettings() {
  const session = useSession();
  if (session.data?.onboardingCompleted) return <AppLayout />;
  return <SettingsPage />;
}

/** Маршрутизация публичных, личных и PRO-разделов. */
export function AppRouter({
  fallback = <AppLoader />,
}: {
  fallback?: ReactNode;
}) {
  return (
    <BrowserRouter>
      <Suspense fallback={fallback}>
        <Routes>
          <Route path="/" element={<Entry />} />
          {renderRoutes(publicRoutes)}
          <Route
            element={
              <HeroStage>
                <Outlet />
              </HeroStage>
            }
          >
            <Route element={<GeneralSettings />}>
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
            <Route element={<WorkspaceGate />}>
              <Route element={<AppLayout />}>
                {renderRoutes(userFreeRoutes)}
                <Route element={<ProGate />}>
                  {renderRoutes(userProRoutes)}
                </Route>
              </Route>
            </Route>
          </Route>
          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
