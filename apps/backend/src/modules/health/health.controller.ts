import type { FastifyRequest, FastifyReply } from "fastify";
import { checkDatabaseConnection } from "@repo/database";

/** Проверка живости сервиса и соединения с БД. */
export class HealthController {
  check = async (_request: FastifyRequest, reply: FastifyReply) => {
    await checkDatabaseConnection();
    return reply.send({ status: "ok" });
  };
}
