import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  aiGoalPlanSchema,
  createGoalWithPlanSchema,
  goalInputSchema,
  stepInputSchema,
} from "@repo/schemas";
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
    return service.create(
      request.currentUser!.id,
      body,
      z.string().uuid().optional().parse(request.headers["idempotency-key"]),
    );
  });
  fastify.post("/with-plan", { schema: { tags: ["Goals"] } }, async (request) =>
    service.createWithPlan(
      request.currentUser!.id,
      createGoalWithPlanSchema.parse(request.body),
      z.string().uuid().optional().parse(request.headers["idempotency-key"]),
    ),
  );
  fastify.post(
    "/:id/plan",
    { schema: { tags: ["Goals"] } },
    async (request) => {
      const { id } = idParam.parse(request.params);
      return service.addPlan(
        request.currentUser!.id,
        id,
        aiGoalPlanSchema.parse(request.body),
        z.string().uuid().optional().parse(request.headers["idempotency-key"]),
      );
    },
  );
  fastify.patch("/:id", { schema: { tags: ["Goals"] } }, async (request) => {
    const { id } = idParam.parse(request.params);
    const body = goalInputSchema.parse(request.body);
    return service.edit(request.currentUser!.id, id, body);
  });
  fastify.delete("/:id", { schema: { tags: ["Goals"] } }, async (request) => {
    const { id } = idParam.parse(request.params);
    await service.remove(request.currentUser!.id, id);
    return {};
  });
  fastify.post(
    "/:id/steps",
    { schema: { tags: ["Goals"] } },
    async (request) => {
      const { id } = idParam.parse(request.params);
      const body = stepInputSchema.parse(request.body);
      return service.addStep(
        request.currentUser!.id,
        id,
        body,
        z.string().uuid().optional().parse(request.headers["idempotency-key"]),
      );
    },
  );
}
