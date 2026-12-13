import type { Credentials, Registration, UserResponse } from "@repo/schemas";

export type UserRole = "USER_FREE" | "USER_PRO";

export interface SessionUser {
  id: string;
  role: UserRole;
}

export interface ISessionService {
  /** Разрешает cookie-сессию в пользователя или null. */
  resolve(request: {
    cookies: Record<string, string | undefined>;
  }): Promise<SessionUser | null>;
  /** Создаёт сессию и возвращает токен для cookie. */
  create(userId: string): Promise<string>;
  /** Завершает текущую сессию. */
  destroy(request: {
    cookies: Record<string, string | undefined>;
  }): Promise<void>;
}

export type { Credentials, Registration, UserResponse };
