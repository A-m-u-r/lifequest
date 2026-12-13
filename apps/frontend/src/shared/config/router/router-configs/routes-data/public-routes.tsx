import { Navigate } from "react-router";
import { LoginPage } from "@/pages/public/login-page";
import { WelcomePage } from "@/pages/public/welcome-page";
import { SelectHeroPage } from "@/pages/onboarding/select-hero-page";
import { SetupSpheresPage } from "@/pages/onboarding/setup-spheres-page";
import type { TRouterNode } from "../routes-configs";

export const publicRoutesFullPaths = {
  ROOT: "/",
  WELCOME: "/welcome",
  LOGIN: "/login",
  REGISTER: "/register",
  VERIFY: "/verify",
  FORGOT_PASSWORD: "/forgot-password",
  RESET_PASSWORD: "/reset-password",
  TERMS: "/terms",
  PRIVACY: "/privacy",
  SETTINGS: "/settings",
  SELECT_HERO: "/onboarding/select-hero",
  SETUP_SPHERES: "/onboarding/setup-spheres",
  FIRST_QUESTS: "/onboarding/first-quests",
} as const;

export const publicRoutes: readonly TRouterNode[] = [
  {
    path: publicRoutesFullPaths.ROOT,
    element: <Navigate replace to={publicRoutesFullPaths.WELCOME} />,
  },
  { path: publicRoutesFullPaths.WELCOME, element: <WelcomePage /> },
  { path: publicRoutesFullPaths.LOGIN, element: <LoginPage /> },
  {
    path: publicRoutesFullPaths.REGISTER,
    element: <LoginPage />,
  },
  { path: publicRoutesFullPaths.VERIFY, element: <></> },
  { path: publicRoutesFullPaths.FORGOT_PASSWORD, element: <></> },
  { path: publicRoutesFullPaths.RESET_PASSWORD, element: <></> },
  { path: publicRoutesFullPaths.TERMS, element: <></> },
  { path: publicRoutesFullPaths.PRIVACY, element: <></> },
  { path: publicRoutesFullPaths.SETTINGS, element: <></> },
  { path: publicRoutesFullPaths.SELECT_HERO, element: <SelectHeroPage /> },
  { path: publicRoutesFullPaths.SETUP_SPHERES, element: <SetupSpheresPage /> },
  {
    path: publicRoutesFullPaths.FIRST_QUESTS,
    element: <SetupSpheresPage />,
  },
];
