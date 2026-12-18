import { matchPath } from "react-router";

export const workspacePaths = {
  today: "/today",
  tasks: "/tasks",
  newTask: "/tasks/new",
  task: "/tasks/:id",
  editTask: "/tasks/:id/edit",
  habits: "/habits",
  goals: "/goals",
  newGoal: "/goals/new",
  newReward: "/rewards/new",
  goal: "/goals/:id",
  hero: "/hero",
  heroSelect: "/hero/select",
  rewards: "/rewards",
  rewardHistory: "/rewards/history",
  achievements: "/achievements",
  party: "/party",
  challenges: "/challenges",
  challenge: "/challenges/:id",
  subscription: "/sub",
  pro: "/pro",
  account: "/settings/account",
  notifications: "/settings/notifications",
  subscriptionSettings: "/settings/subscription",
  settings: "/settings",
} as const;

export const proPaths = {
  analytics: "/hero/analytics/deep",
  customize: "/hero/customize",
  templates: "/quests/templates/premium",
} as const;

/** Принимает только внутренние пути из реестра приложения. */
export function safeDestination(value: string | null) {
  if (
    !value?.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    Array.from(value).some((character) => character.charCodeAt(0) <= 32)
  )
    return "/today";
  const pathname = value.split(/[?#]/, 1)[0];
  if (
    /%2f|%5c|%2e/i.test(pathname) ||
    pathname.split("/").some((part) => part === "." || part === "..")
  )
    return "/today";
  return [...Object.values(workspacePaths), ...Object.values(proPaths)].some(
    (pattern) => matchPath(pattern, pathname),
  )
    ? value
    : "/today";
}

/** Переносит целевой экран между шагами входа и онбординга. */
export function destinationLink(
  path: string,
  value: string | null,
  extra?: Record<string, string>,
) {
  const params = new URLSearchParams(extra);
  if (value) params.set("redirect", safeDestination(value));
  return params.size ? `${path}?${params}` : path;
}

/** Источник экрана хранится в URL и переживает перезагрузку и открытие в новой вкладке. */
export function returnLink(
  path: string,
  returnTo: string,
  redirect: string | null = null,
) {
  return destinationLink(path, redirect, { returnTo });
}

/** Разрешены только конкретные точки входа этого экрана. */
export function returnDestination<Path extends string>(
  params: URLSearchParams,
  fallback: Path,
  ...allowed: Path[]
) {
  const from = params.get("returnTo");
  return allowed.find((path) => path === from) ?? fallback;
}

/** Карточка и редактор открываются из двух списков. */
export function taskReturn(params: URLSearchParams) {
  const backTo = returnDestination(params, "/tasks", "/today");
  return { backTo, backLabel: backTo === "/today" ? "Сегодня" : "Все дела" };
}
