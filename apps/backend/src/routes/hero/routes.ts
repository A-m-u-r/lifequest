import type { FastifyInstance } from "fastify";
import { heroSelectSchema } from "@repo/schemas";
import { HeroService } from "@modules/hero/hero.service";

export default async function heroRoutes(fastify: FastifyInstance) {
  const service = new HeroService();

  fastify.addHook("preHandler", fastify.authenticate);

  fastify.get("/me", { schema: { tags: ["Hero"] } }, async (request) =>
    service.me(request.currentUser!.id),
  );
  fastify.post("/select", { schema: { tags: ["Hero"] } }, async (request) => {
    const body = heroSelectSchema.parse(request.body);
    await service.select(request.currentUser!.id, body.heroId);
    return {};
  });
}
