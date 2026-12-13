type DraftField = "hero" | "spheres" | "quests";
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

/** Выбирает первый незавершённый шаг. */
export function onboardingStep() {
  if (!readOnboardingDraft("hero").length) return "/onboarding/select-hero";
  if (!readOnboardingDraft("spheres").length)
    return "/onboarding/setup-spheres";
  return "/onboarding/first-quests";
}

/** Очищает черновик после сохранения в аккаунт. */
export function clearOnboardingDraft() {
  for (const field of ["hero", "spheres", "quests"] as const)
    saveOnboardingDraft(field, []);
}
