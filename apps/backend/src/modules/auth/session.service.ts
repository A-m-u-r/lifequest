import { and, eq, gt } from "drizzle-orm";
import type { DatabaseType } from "@repo/database";
import { sessions, users } from "@repo/database";
import { generateToken, hashToken } from "@utils/session-code";
import { AppConfig } from "@config/app.config";
import type { ISessionService, SessionUser } from "./auth.types";

/** Cookie-сессии: токен живёт в cookie, в БД — только его sha256-хэш. */
export class SessionService implements ISessionService {
  constructor(private db: DatabaseType) {}

  async resolve(request: {
    cookies: Record<string, string | undefined>;
  }): Promise<SessionUser | null> {
    const token = request.cookies[AppConfig.SESSION_COOKIE_NAME];
    if (!token) return null;

    const [row] = await this.db
      .select({
        id: sessions.id,
        userId: sessions.userId,
        role: users.role,
        expiresAt: sessions.expiresAt,
      })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(
        and(
          eq(sessions.tokenHash, hashToken(token)),
          gt(sessions.expiresAt, new Date()),
        ),
      )
      .limit(1);
    if (!row) return null;

    return { id: row.userId, role: row.role };
  }

  async create(userId: string): Promise<string> {
    const token = generateToken();
    await this.db.insert(sessions).values({
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + AppConfig.SESSION_COOKIE_MAX_AGE * 1000),
    });
    return token;
  }

  async destroy(request: {
    cookies: Record<string, string | undefined>;
  }): Promise<void> {
    const token = request.cookies[AppConfig.SESSION_COOKIE_NAME];
    if (!token) return;
    await this.db
      .delete(sessions)
      .where(eq(sessions.tokenHash, hashToken(token)));
  }
}
