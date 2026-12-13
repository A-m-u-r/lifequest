import { isAxiosError } from "axios";
import { api } from "../api-instance";
import type { Credentials, Registration, User } from "../contracts";

/** Действия с учётной записью и cookie-сессией. */
export const authService = {
  async me() {
    try {
      return (await api.get<User>("/auth/me")).data;
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401) return null;
      throw error;
    }
  },
  login: (payload: Credentials) => api.post("/auth/login", payload),
  register: (payload: Registration) =>
    api.post<{ demoCode?: string }>("/auth/register", payload),
  verify: (payload: { email: string; code: string }) =>
    api.post("/auth/verify", payload),
  forgotPassword: (email: string) =>
    api.post<{ demoCode?: string }>("/auth/forgot-password", { email }),
  resetPassword: (payload: Credentials & { code: string }) =>
    api.post("/auth/reset-password", payload),
  logout: () => api.post("/auth/logout"),
};
