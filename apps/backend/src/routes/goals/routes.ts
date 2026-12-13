import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { goalInputSchema, stepInputSchema } from "@repo/schemas";
import { GoalService } from "@modules/goal/goal.service";

const idParam = z.object({ id: z.string().uuid() });

export default async function goalRoutes(fastify: FastifyInstance) {
  const service = new GoalService();

  fastify.addHook("preHandler", fastify.authenticate);

  fastify.get("/", { schema: { tags: ["Goals"] } }, async (request) =>
    service.list(request.currentUser!.id),
  );
  fastify.get("/:id", { schema: { tags: ["Goals"] } }, async (request) => {
    const { id } = idParam.parse(request.params);
    return service.get(request.currentUser!.id, id);
  });
  fastify.post("/", { schema: { tags: ["Goals"] } }, async (request) => {
    const body = goalInputSchema.parse(request.body);
    return service.create(request.currentUser!.id, body);
  });
  fastify.post(
    "/:id/steps",
    { schema: { tags: ["Goals"] } },
    async (request) => {
      const { id } = idParam.parse(request.params);
      const body = stepInputSchema.parse(request.body);
      return service.addStep(request.currentUser!.id, id, body);
    },
  );
}
