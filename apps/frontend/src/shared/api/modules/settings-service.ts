import { api } from "../api-instance";
import type { LegalDocument, Notifications } from "../contracts";

/** Настройки, данные аккаунта и опубликованные документы. */
export const settingsService = {
  rename: (name: string) => api.patch("/users/me", { name }),
  notifications: async () =>
    (await api.get<Notifications>("/settings/notifications")).data,
  saveNotifications: (payload: Notifications) =>
    api.patch("/settings/notifications", payload),
  exportAccount: async () => (await api.get<unknown>("/users/me/export")).data,
  deleteAccount: () => api.delete("/users/me"),
  legal: async (kind: "terms" | "privacy") =>
    (await api.get<LegalDocument>(`/legal/${kind}`)).data,
};
