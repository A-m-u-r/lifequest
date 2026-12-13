import type { FastifyInstance } from "fastify";
import { HeroService } from "@modules/hero/hero.service";
import { TaskService } from "@modules/task/task.service";

export default async function walletRoutes(fastify: FastifyInstance) {
  const service = new TaskService(new HeroService());

  fastify.addHook("preHandler", fastify.authenticate);
  fastify.get("/", { schema: { tags: ["Wallet"] } }, async (request) =>
    service.wallet(request.currentUser!.id),
  );
}
