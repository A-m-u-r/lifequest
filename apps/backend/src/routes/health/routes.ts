import type { FastifyInstance } from "fastify";
import { HealthController } from "@modules/health/health.controller";

export default async function healthRoutes(fastify: FastifyInstance) {
  const controller = new HealthController();

  fastify.get("/", { schema: { tags: ["Health"] } }, controller.check);
}
