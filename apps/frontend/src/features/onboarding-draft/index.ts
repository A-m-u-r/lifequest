type DraftField = "hero" | "spheres" | "quests";
const memory = new Map<DraftField, string[]>();

export function readOnboardingDraft(field: DraftField): string[] {
  try {
    const value: unknown = JSON.parse(
      sessionStorage.getItem(`lifequest.onboarding.${field}`) ?? "[]",
    );
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return memory.get(field) ?? [];
  }
}

export function saveOnboardingDraft(field: DraftField, value: string[]) {
  memory.set(field, value);
  try {
    sessionStorage.setItem(
      `lifequest.onboarding.${field}`,
      JSON.stringify(value),
    );
  } catch {
    // The screen can still keep the current selection in memory.
  }
}
