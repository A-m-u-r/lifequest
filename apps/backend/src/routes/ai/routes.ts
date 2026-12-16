import type { FastifyInstance, FastifyReply } from "fastify";
import {
  aiGoalPlanRequestSchema,
  aiTaskEstimateRequestSchema,
} from "@repo/schemas";
import { AiService } from "@modules/ai/ai.service";

function disconnectSignal(reply: FastifyReply) {
  const controller = new AbortController();
  reply.raw.once("close", () => {
    if (!reply.raw.writableEnded) controller.abort();
  });
  return controller.signal;
}

export default async function aiRoutes(fastify: FastifyInstance) {
  const service = new AiService();
  fastify.addHook("preHandler", fastify.authenticate);
  fastify.post(
    "/goal-plan",
    { schema: { tags: ["AI"] } },
    async (request, reply) =>
      service.plan(
        aiGoalPlanRequestSchema.parse(request.body),
        disconnectSignal(reply),
      ),
  );
  fastify.post(
    "/task-estimate",
    { schema: { tags: ["AI"] } },
    async (request, reply) =>
      service.estimate(
        aiTaskEstimateRequestSchema.parse(request.body),
        disconnectSignal(reply),
      ),
  );
}
