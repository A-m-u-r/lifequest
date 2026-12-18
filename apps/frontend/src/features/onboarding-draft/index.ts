import type { Onboarding, THeroId } from "@/shared/api";

type DraftField = "hero" | "spheres" | "quests" | "owner" | "submitted";
const memory = new Map<DraftField, string[]>();

/** Читает черновик текущего онбординга. */
export function readOnboardingDraft(field: DraftField): string[] {
  try {
    const raw = sessionStorage.getItem(`lifequest.onboarding.${field}`);
    if (raw === null) return memory.get(field) ?? [];
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return memory.get(field) ?? [];
  }
}

/** Сохраняет выбранные значения при переходе и обновлении страницы. */
export function saveOnboardingDraft(field: DraftField, value: string[]) {
  memory.set(field, value);
  try {
    sessionStorage.setItem(
      `lifequest.onboarding.${field}`,
      JSON.stringify(value),
    );
  } catch {
    /* Черновик остаётся в памяти вкладки. */
  }
}

/** Первый незавершённый шаг: спутник, затем сферы. Финальный шаг завершает онбординг сам. */
export function onboardingStep() {
  if (!readOnboardingDraft("hero").length) return "/onboarding/select-hero";
  return "/onboarding/setup-spheres";
}

/** Очищает черновик после сохранения в аккаунт. */
export function clearOnboardingDraft() {
  for (const field of [
    "hero",
    "spheres",
    "quests",
    "owner",
    "submitted",
  ] as const)
    saveOnboardingDraft(field, []);
}
/** Гостевой выбор получает только та учётная запись, для которой начата регистрация. */
export function bindDraft(email: string) {
  const normalized = email.trim().toLowerCase();
  const [owner] = readOnboardingDraft("owner");
  if (owner && owner !== normalized) clearOnboardingDraft();
  saveOnboardingDraft("owner", [normalized]);
}

/** Только явно подтверждённый гостевой выбор переносится после проверки почты. */
export function submittedOnboarding(email: string): Onboarding | undefined {
  const [owner] = readOnboardingDraft("owner");
  const [heroId] = readOnboardingDraft("hero");
  const spheres = readOnboardingDraft("spheres");
  if (
    owner !== email.trim().toLowerCase() ||
    !heroId ||
    !spheres.length ||
    readOnboardingDraft("submitted")[0] !== heroId
  )
    return;
  return {
    heroId: heroId as THeroId,
    spheres,
    templateIds: readOnboardingDraft("quests"),
  };
}
