import { Navigate, useLocation } from "react-router";
import { ProgressBar } from "@repo/ui/atoms/progress-bar";
import { LoginPage } from "@/pages/public/login-page";
import { WelcomePage } from "@/pages/public/welcome-page";
import { AccountAccessPage } from "@/pages/public/account-access-page";
import { LegalPage } from "@/pages/public/legal-page";
import { SelectHeroPage } from "@/pages/onboarding/select-hero-page";
import { SetupSpheresPage } from "@/pages/onboarding/setup-spheres-page";
import { FirstQuestsPage } from "@/pages/onboarding/first-quests-page";
import type { TRouterNode } from "@/shared/config/router";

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

function LegacyOnboarding() {
  const { pathname, search } = useLocation();
  return (
    <Navigate
      replace
      to={pathname.replace(/^\/onbording/i, "/onboarding") + search}
    />
  );
}

const onboardingRoutes = [
  { path: publicRoutesFullPaths.SELECT_HERO, element: <SelectHeroPage /> },
  { path: publicRoutesFullPaths.SETUP_SPHERES, element: <SetupSpheresPage /> },
  { path: publicRoutesFullPaths.FIRST_QUESTS, element: <FirstQuestsPage /> },
];

export const publicRoutes: readonly TRouterNode[] = [
  { path: publicRoutesFullPaths.WELCOME, element: <WelcomePage /> },
  { path: publicRoutesFullPaths.LOGIN, element: <LoginPage /> },
  { path: publicRoutesFullPaths.REGISTER, element: <LoginPage /> },
  ...[
    publicRoutesFullPaths.VERIFY,
    publicRoutesFullPaths.FORGOT_PASSWORD,
    publicRoutesFullPaths.RESET_PASSWORD,
  ].map((path) => ({ path, element: <AccountAccessPage key={path} /> })),
  { path: publicRoutesFullPaths.TERMS, element: <LegalPage /> },
  { path: publicRoutesFullPaths.PRIVACY, element: <LegalPage /> },
  ...onboardingRoutes.map(({ path, element }, index) => ({
    path,
    element: (
      <>
        <ProgressBar
          placement="top"
          value={((index + 1) / onboardingRoutes.length) * 100}
          aria-label="Настройка LifeQuest"
          aria-valuetext={`Шаг ${index + 1} из ${onboardingRoutes.length}`}
        />
        {element}
      </>
    ),
  })),
  { path: "/onbording/*", element: <LegacyOnboarding /> },
];
