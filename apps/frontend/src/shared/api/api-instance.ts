import axios from "axios";
import { queryClient } from "@/shared/config/query-client";

export const isDemo = import.meta.env.VITE_DEMO === "true";

/** Единый транспорт. Деморежим подключается только явным флагом. */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api/v1",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
  adapter: isDemo
    ? async (config) =>
        (await import("./__mocks__/adapter")).demoAdapter(config)
    : undefined,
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
