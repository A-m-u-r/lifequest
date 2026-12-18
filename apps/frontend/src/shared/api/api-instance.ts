import axios from "axios";
import { queryClient } from "@/shared/config/query-client";

export const isDemo = import.meta.env.VITE_DEMO === "true";

/** Единый транспорт. Деморежим подключается только явным флагом. */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api/v1",
  withCredentials: true,
  adapter: isDemo
    ? async (config) =>
        (await import("./__mocks__/adapter")).demoAdapter(config)
    : undefined,
});

api.interceptors.request.use((config) => {
  config.headers.set(
    "X-Time-Zone",
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  return config;
});

api.interceptors.response.use(undefined, (error: unknown) => {
  if (
    axios.isAxiosError(error) &&
    error.response?.status === 401 &&
    !error.config?.url?.startsWith("/auth/")
  ) {
    void queryClient.invalidateQueries({ queryKey: ["session"] });
  }
  return Promise.reject(error);
});

// Повтор с тем же содержимым после потери ответа получает прежний ключ.
// В хранилище остаются только хеш и UUID, без названий личных дел.
const pendingCreates = new Map<string, string>();
export async function createRecord<T = unknown>(url: string, payload: unknown) {
  const user = queryClient.getQueryData<{ id: string }>(["session"]);
  if (isDemo || !crypto.subtle) return api.post<T>(url, payload);
  const input = new TextEncoder().encode(
    JSON.stringify([user?.id, url, payload]),
  );
  const hash = await crypto.subtle.digest("SHA-256", input);
  const slot =
    "lifequest.create." +
    Array.from(new Uint8Array(hash), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
  let key = pendingCreates.get(slot);
  try {
    key ??= sessionStorage.getItem(slot) ?? undefined;
  } catch {
    /* Приватная вкладка */
  }
  key ??= crypto.randomUUID();
  pendingCreates.set(slot, key);
  try {
    sessionStorage.setItem(slot, key);
  } catch {
    /* Повтор доступен до перезагрузки */
  }
  const response = await api.post<T>(url, payload, {
    headers: { "Idempotency-Key": key },
  });
  if (pendingCreates.get(slot) === key) pendingCreates.delete(slot);
  try {
    if (sessionStorage.getItem(slot) === key) sessionStorage.removeItem(slot);
  } catch {
    /* Хранилище недоступно */
  }
  return response;
}
