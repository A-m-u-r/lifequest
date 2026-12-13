import { describe, expect, it } from "vitest";
import fastify from "fastify";
import { ZodError } from "zod";

import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  HttpError,
  InternalServerError,
  NotFoundError,
  UnauthorizedError,
} from "@error";

// Проверяем классы ошибок и их HTTP-статусы (контракт фронтенда).
describe("HttpError hierarchy", () => {
  it("каждая ошибка несёт свой статус и сообщение", () => {
    expect(new BadRequestError().message).toBe("Некорректный запрос");
    expect(new UnauthorizedError()._statusCode).toBe(401);
    expect(new ForbiddenError()._statusCode).toBe(403);
    expect(new NotFoundError()._statusCode).toBe(404);
    expect(new ConflictError()._statusCode).toBe(409);
    expect(new InternalServerError()._statusCode).toBe(500);
    expect(new HttpError("boom", 418)._statusCode).toBe(418);
  });

  it("наследование от Error сохранено", () => {
    const error = new NotFoundError();
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(HttpError);
    expect(error.name).toBe("NotFoundError");
  });
});

describe("error handler behavior (unit)", () => {
  const buildApp = async () => {
    const app = fastify({ logger: false });
    const { default: errorPlugin } =
      await import("../../src/libs/plugins/app/error.plugin");
    await app.register(errorPlugin);
    return app;
  };

  it("HttpError → свой статус и { message }", async () => {
    const app = await buildApp();
    app.get("/t", async () => {
      throw new ForbiddenError("Нет прав");
    });
    await app.ready();
    const res = await app.inject({ method: "GET", url: "/t" });
    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({ message: "Нет прав" });
    await app.close();
  });

  it("ZodError → 422 с первым сообщением", async () => {
    const app = await buildApp();
    app.get("/t", async () => {
      throw new ZodError([
        {
          code: "custom",
          path: ["email"],
          message: "Неверный email",
        } as never,
      ]);
    });
    await app.ready();
    const res = await app.inject({ method: "GET", url: "/t" });
    expect(res.statusCode).toBe(422);
    expect(res.json()).toEqual({ message: "Неверный email" });
    await app.close();
  });

  it("невалидный uuid в id → 404 «Запись не найдена»", async () => {
    const app = await buildApp();
    const { idParamSchema } = await import("@repo/schemas");
    app.get("/t/:id", async (request) => {
      idParamSchema.parse(request.params);
      return {};
    });
    await app.ready();
    const res = await app.inject({ method: "GET", url: "/t/999" });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ message: "Запись не найдена" });
    await app.close();
  });

  it("обычная ошибка → 500 без утечки деталей", async () => {
    const app = await buildApp();
    app.get("/t", async () => {
      throw new Error("secret internal detail");
    });
    await app.ready();
    const res = await app.inject({ method: "GET", url: "/t" });
    expect(res.statusCode).toBe(500);
    expect(res.json()).toEqual({ message: "Внутренняя ошибка сервера" });
    await app.close();
  });
});

describe("schemas", () => {
  it("registrationSchema требует consent=true", async () => {
    const { registrationSchema } = await import("@repo/schemas");
    expect(() =>
      registrationSchema.parse({
        name: "Имя",
        email: "a@b.ru",
        password: "password123",
        consent: false,
      }),
    ).toThrow();
    expect(
      registrationSchema.safeParse({
        name: "Имя",
        email: "a@b.ru",
        password: "password123",
        consent: true,
      }).success,
    ).toBe(true);
  });

  it("credentialsSchema минимум 8 символов пароль", async () => {
    const { credentialsSchema } = await import("@repo/schemas");
    expect(
      credentialsSchema.safeParse({ email: "a@b.ru", password: "short" })
        .success,
    ).toBe(false);
    expect(
      credentialsSchema.safeParse({
        email: "a@b.ru",
        password: "long-enough",
      }).success,
    ).toBe(true);
  });
});
