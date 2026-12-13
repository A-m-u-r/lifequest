import { api } from "@/shared/api/api-instance";

export const authService = {
  me: () => api.get<any>("/auth/me"),
};