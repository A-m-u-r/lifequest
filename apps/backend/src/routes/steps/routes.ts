import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { stepDoneSchema } from "@repo/schemas";
import { GoalService } from "@modules/goal/goal.service";

const idParam = z.object({ id: z.string().uuid() });

export default async function stepRoutes(fastify: FastifyInstance) {
  const service = new GoalService();

  fastify.addHook("preHandler", fastify.authenticate);
  fastify.patch(
    "/:id/done",
    { schema: { tags: ["Goals"] } },
    async (request) => {
      const { id } = idParam.parse(request.params);
      const body = stepDoneSchema.parse(request.body);
      await service.setStepDone(request.currentUser!.id, id, body.done);
      return {};
    },
  );
}
