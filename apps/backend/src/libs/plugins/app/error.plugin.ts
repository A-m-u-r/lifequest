import { ZodError } from "zod";
import fp from "fastify-plugin";
import { HttpError, NotFoundError } from "@error";
import type { FastifyError } from "fastify";

/** Невалидный формат id в пути — тот же 404, что и у чужого ресурса. */
const isBadIdParam = (err: ZodError): boolean =>
  err.issues.some(
    (issue) =>
      issue.path[0] === "id" &&
      issue.code === "invalid_string" &&
      (issue as { validation?: unknown }).validation === "uuid",
  );

/** Единый формат ошибок: { message } — контракт фронтенда. */
export default fp(async function (fastify) {
  fastify.setErrorHandler((err: FastifyError, request, reply) => {
    if (err instanceof ZodError) {
      if (isBadIdParam(err)) {
        const notFound = new NotFoundError();
        return reply.status(notFound._statusCode).send({
          message: notFound.message,
        });
      }
      const issue = err.issues[0];
      return reply
        .status(422)
        .send({ message: issue?.message ?? "Некорректные данные" });
    }

    if (err instanceof HttpError)
      return reply.status(err._statusCode).send({ message: err.message });

    const code = err.statusCode ?? 500;
    if (code >= 400 && code < 500)
      return reply
        .status(code)
        .send({ message: err.message || "Некорректный запрос" });

    request.log.error({ err }, "Необработанная ошибка");
    return reply.status(500).send({ message: "Внутренняя ошибка сервера" });
  });
});
