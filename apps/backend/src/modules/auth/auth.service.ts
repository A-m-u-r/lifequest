import { and, eq, isNull } from "drizzle-orm";
import type { DatabaseType } from "@repo/database";
import { authCodes, users, userSettings } from "@repo/database";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from "@error";
import { Hash, generateCode, hashToken } from "@utils";
import { sendMail, authCodeTemplate } from "@mail";
import type { Credentials, Registration, UserRole } from "./auth.types";
import type { UserResponse } from "@repo/schemas";

const CODE_TTL_MINUTES = 30;

type StoredUser = typeof users.$inferSelect;

/** Аккаунты, cookie-сессии и коды подтверждения. */
export class AuthService {
  constructor(private db: DatabaseType) {}

  async register(payload: Registration): Promise<{ demoCode?: string }> {
    const email = payload.email.trim().toLowerCase();
    const existing = await this.findByEmail(email);
    if (existing)
      throw new ConflictError("Аккаунт с этим адресом уже существует.");

    const [user] = await this.db
      .insert(users)
      .values({
        email,
        name: payload.name.trim(),
        passwordHash: await Hash.hash(payload.password),
        consentGivenAt: new Date(),
      })
      .returning();
    if (!user) throw new Error("Не удалось создать аккаунт");

    await this.db.insert(userSettings).values({ userId: user.id });
    const code = await this.issueCode(user.id, "verify");
    await this.sendCode(email, code, "Подтвердите адрес электронной почты.");
    return {};
  }

  async login(
    payload: Credentials,
  ): Promise<{ userId: string; role: UserRole }> {
    const email = payload.email.trim().toLowerCase();
    const user = await this.findByEmail(email);
    if (!user || !(await Hash.compare(payload.password, user.passwordHash)))
      throw new UnauthorizedError("Проверьте почту и пароль.");

    const pending = await this.pendingCode(user.id, "verify");
    if (pending) throw new ForbiddenError("Сначала подтвердите почту.");

    return { userId: user.id, role: user.role };
  }

  async verify(
    email: string,
    code: string,
  ): Promise<{ userId: string; role: UserRole }> {
    const user = await this.findByEmail(email.trim().toLowerCase());
    if (!user) throw new BadRequestError("Введите верный код подтверждения.");

    const record = await this.pendingCode(user.id, "verify");
    if (!record || record.codeHash !== hashToken(code))
      throw new BadRequestError("Введите верный код подтверждения.");

    await this.db
      .update(authCodes)
      .set({ consumedAt: new Date() })
      .where(eq(authCodes.id, record.id));
    return { userId: user.id, role: user.role };
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.findByEmail(email.trim().toLowerCase());
    if (!user) return; // Не раскрываем, существует ли аккаунт.
    const code = await this.issueCode(user.id, "reset");
    await this.sendCode(
      user.email,
      "Восстановление пароля",
      authCodeTemplate(code, "Код для восстановления пароля:"),
    );
  }

  async resetPassword(payload: Credentials & { code: string }): Promise<void> {
    const email = payload.email.trim().toLowerCase();
    const user = await this.findByEmail(email);
    const record = user ? await this.pendingCode(user.id, "reset") : undefined;
    if (!user || !record || record.codeHash !== hashToken(payload.code))
      throw new BadRequestError("Введите верный код восстановления.");

    await this.db
      .update(users)
      .set({ passwordHash: await Hash.hash(payload.password) })
      .where(eq(users.id, user.id));
    await this.db
      .update(authCodes)
      .set({ consumedAt: new Date() })
      .where(eq(authCodes.id, record.id));
  }

  async toResponse(user: StoredUser): Promise<UserResponse> {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      heroId: user.heroId ?? undefined,
      onboardingCompleted: user.onboardingCompleted,
    };
  }

  private async findByEmail(email: string): Promise<StoredUser | undefined> {
    const [row] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return row;
  }

  private async issueCode(userId: string, kind: string): Promise<string> {
    const code = generateCode();
    await this.db.insert(authCodes).values({
      userId,
      kind,
      codeHash: hashToken(code),
      expiresAt: new Date(Date.now() + CODE_TTL_MINUTES * 60_000),
    });
    return code;
  }

  private async pendingCode(userId: string, kind: string) {
    const [row] = await this.db
      .select()
      .from(authCodes)
      .where(
        and(
          eq(authCodes.userId, userId),
          eq(authCodes.kind, kind),
          isNull(authCodes.consumedAt),
        ),
      )
      .orderBy(authCodes.createdAt)
      .limit(1);
    if (!row || row.expiresAt < new Date()) return undefined;
    return row;
  }

  private async sendCode(email: string, code: string, action: string) {
    await sendMail(email, "Код LifeQuest", authCodeTemplate(code, action));
  }
}
