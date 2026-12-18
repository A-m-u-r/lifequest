import { beforeAll, describe, expect, it, vi } from "vitest";
import { and, eq } from "drizzle-orm";
import { db, authCodes, users } from "@repo/database";
import { AuthService } from "@modules/auth/auth.service";
import { SessionService } from "@modules/auth/session.service";
import { AuthController } from "@modules/auth/auth.controller";
import { createUser, testEmail, testHooks } from "../helpers";
import fastify from "fastify";
import cookie from "@fastify/cookie";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";

vi.mock("@mail", async (importOriginal) => {
  const original = await importOriginal<typeof import("@mail")>();
  return { ...original, sendMail: vi.fn(async () => undefined) };
});

const { sendMail } = await import("@mail");
const mockedSendMail = vi.mocked(sendMail);

testHooks();

const buildApp = async () => {
  const app = fastify({ logger: false }).withTypeProvider<ZodTypeProvider>();
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  await app.register(cookie, { secret: "test-cookie-secret" });

  // Копия поведения error.plugin.ts без autoload-обвязки.
  const { ZodError } = await import("zod");
  const { HttpError } = await import("@error");
  app.setErrorHandler((err, _request, reply) => {
    if (err instanceof ZodError)
      return reply
        .status(422)
        .send({ message: err.issues[0]?.message ?? "Некорректные данные" });
    if (err instanceof HttpError)
      return reply.status(err._statusCode).send({ message: err.message });
    const fastifyError = err as { statusCode?: number; message?: string };
    const code = fastifyError.statusCode ?? 500;
    if (code >= 400 && code < 500)
      return reply.status(code).send({ message: fastifyError.message });
    return reply.status(500).send({ message: "Внутренняя ошибка сервера" });
  });

  const sessionService = new SessionService(db);
  const controller = new AuthController(new AuthService(db), sessionService);

  app.decorate("sessionService", sessionService);
  app.post("/auth/register", controller.register);
  app.post("/auth/login", controller.login);
  app.post("/auth/verify", controller.verify);
  app.post("/auth/forgot-password", controller.forgotPassword);
  app.post("/auth/reset-password", controller.resetPassword);
  app.post("/auth/logout", controller.logout);

  await app.ready();
  return app;
};

const lastEmailedCode = (): string => {
  const html = mockedSendMail.mock.calls.at(-1)?.[2] ?? "";
  const code = /letter-spacing:6px[^>]*>(\d{6})/u.exec(html)?.[1];
  if (!code) throw new Error("Код не найден в письме");
  return code;
};

describe("auth flow (integration)", () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    app = await buildApp();
  });

  it("register создаёт пользователя, настройки и отправляет код", async () => {
    const email = testEmail();
    const res = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { name: "Имя", email, password: "password123", consent: true },
    });
    expect(res.statusCode).toBe(200);

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    expect(user).toBeDefined();
    expect(user?.passwordHash).not.toBe("password123");
    expect(mockedSendMail).toHaveBeenCalled();
  });

  it("login до подтверждения почты запрещён", async () => {
    const email = testEmail();
    await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { name: "Имя", email, password: "password123", consent: true },
    });
    const res = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email, password: "password123" },
    });
    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({ message: "Сначала подтвердите почту." });
  });

  it("verify по коду из письма подтверждает почту и выдаёт cookie", async () => {
    const email = testEmail();
    await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { name: "Имя", email, password: "password123", consent: true },
    });
    const code = lastEmailedCode();

    const verifyRes = await app.inject({
      method: "POST",
      url: "/auth/verify",
      payload: { email, code },
    });
    expect(verifyRes.statusCode).toBe(200);
    const setCookie = verifyRes.headers["set-cookie"];
    const cookieHeader = Array.isArray(setCookie)
      ? setCookie.join("; ")
      : (setCookie ?? "");
    expect(cookieHeader).toContain("lifequest_session=");

    const loginRes = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email, password: "password123" },
    });
    expect(loginRes.statusCode).toBe(200);
  });

  it("verify с неверным кодом — 400", async () => {
    const email = testEmail();
    await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { name: "Имя", email, password: "password123", consent: true },
    });
    const res = await app.inject({
      method: "POST",
      url: "/auth/verify",
      payload: { email, code: "000000" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({
      message: "Введите верный код подтверждения.",
    });
  });

  it("register с занятым email — 409", async () => {
    const email = testEmail();
    const payload = {
      name: "Имя",
      email,
      password: "password123",
      consent: true,
    };
    await app.inject({ method: "POST", url: "/auth/register", payload });
    const res = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload,
    });
    expect(res.statusCode).toBe(409);
  });

  it("login с неверным паролем — 401", async () => {
    const email = testEmail();
    const { id } = await createUser({
      email,
      passwordHash: "x",
      onboardingCompleted: true,
    });
    await db
      .delete(authCodes)
      .where(and(eq(authCodes.userId, id), eq(authCodes.kind, "verify")));
    const res = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email, password: "password123" },
    });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toEqual({ message: "Проверьте почту и пароль." });
  });

  it("forgot/reset password меняет пароль и одноразово гасит код", async () => {
    const email = testEmail();
    const { id } = await createUser({
      email,
      passwordHash: "x",
      onboardingCompleted: true,
    });
    await db
      .delete(authCodes)
      .where(and(eq(authCodes.userId, id), eq(authCodes.kind, "verify")));

    const forgot = await app.inject({
      method: "POST",
      url: "/auth/forgot-password",
      payload: { email },
    });
    expect(forgot.statusCode).toBe(200);
    const code = lastEmailedCode();

    const reset = await app.inject({
      method: "POST",
      url: "/auth/reset-password",
      payload: { email, code, password: "newpassword1" },
    });
    expect(reset.statusCode).toBe(200);

    // Повторное использование того же кода — 400.
    const reuse = await app.inject({
      method: "POST",
      url: "/auth/reset-password",
      payload: { email, code, password: "anotherpass1" },
    });
    expect(reuse.statusCode).toBe(400);

    const login = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email, password: "newpassword1" },
    });
    expect(login.statusCode).toBe(200);
  });

  it("forgot-password для неизвестного email — тихий 200", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/auth/forgot-password",
      payload: { email: testEmail() },
    });
    expect(res.statusCode).toBe(200);
  });

  it("logout завершает сессию", async () => {
    const email = testEmail();
    const reg = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { name: "Имя", email, password: "password123", consent: true },
    });
    expect(reg.statusCode).toBe(200);
    const code = lastEmailedCode();
    await app.inject({
      method: "POST",
      url: "/auth/verify",
      payload: { email, code },
    });
    const login = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email, password: "password123" },
    });
    expect(login.statusCode).toBe(200);

    const logout = await app.inject({ method: "POST", url: "/auth/logout" });
    expect(logout.statusCode).toBe(200);
  });
});

it("отказ SMTP откатывает регистрацию, адрес можно использовать повторно", async () => {
  const email = testEmail(),
    service = new AuthService(db);
  const data = {
    name: "Тест",
    email,
    password: "password123",
    consent: true as const,
  };
  mockedSendMail.mockRejectedValueOnce(new Error("SMTP offline"));
  await expect(service.register(data)).rejects.toThrow("SMTP offline");
  expect(
    await db.select().from(users).where(eq(users.email, email)),
  ).toHaveLength(0);
  await service.register(data);
  expect(
    await db.select().from(users).where(eq(users.email, email)),
  ).toHaveLength(1);
});
