import type { FastifyReply, FastifyRequest } from "fastify";
import { eq } from "drizzle-orm";
import { db, users } from "@repo/database";
import {
  credentialsSchema,
  forgotPasswordSchema,
  registrationSchema,
  resetPasswordSchema,
  verifySchema,
  type UserResponse,
} from "@repo/schemas";
import { AppConfig } from "@config/app.config";
import { UnauthorizedError } from "@error/unauthorized.error";
import { AuthService } from "./auth.service";
import type { ISessionService } from "./auth.types";

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: AppConfig.APP_ENV === "production",
  path: "/",
  maxAge: AppConfig.SESSION_COOKIE_MAX_AGE,
};

/** HTTP-слой аккаунтов: cookie-сессия, коды подтверждения, восстановление. */
export class AuthController {
  constructor(
    private authService: AuthService,
    private sessionService: ISessionService,
  ) {}

  me = async (request: FastifyRequest): Promise<UserResponse> => {
    if (!request.currentUser) throw new UnauthorizedError();
    const user = await this.loadUser(request.currentUser.id);
    if (!user) throw new UnauthorizedError();
    return this.authService.toResponse(user);
  };

  register = async (
    request: FastifyRequest,
  ): Promise<Record<string, never>> => {
    const body = registrationSchema.parse(request.body);
    await this.authService.register(body);
    return {};
  };

  login = async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<Record<string, never>> => {
    const body = credentialsSchema.parse(request.body);
    const { userId } = await this.authService.login(body);
    const token = await this.sessionService.create(userId);
    void reply.setCookie(AppConfig.SESSION_COOKIE_NAME, token, cookieOptions);
    return {};
  };

  verify = async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<Record<string, never>> => {
    const body = verifySchema.parse(request.body);
    const { userId } = await this.authService.verify(body.email, body.code);
    const token = await this.sessionService.create(userId);
    void reply.setCookie(AppConfig.SESSION_COOKIE_NAME, token, cookieOptions);
    return {};
  };

  forgotPassword = async (
    request: FastifyRequest,
  ): Promise<Record<string, never>> => {
    const body = forgotPasswordSchema.parse(request.body);
    await this.authService.forgotPassword(body.email);
    return {};
  };

  resetPassword = async (
    request: FastifyRequest,
  ): Promise<Record<string, never>> => {
    const body = resetPasswordSchema.parse(request.body);
    await this.authService.resetPassword(body);
    return {};
  };

  logout = async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<Record<string, never>> => {
    await this.sessionService.destroy(request);
    void reply.clearCookie(AppConfig.SESSION_COOKIE_NAME, { path: "/" });
    return {};
  };

  private async loadUser(id: string) {
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return row;
  }
}
