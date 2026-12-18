import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { claimSchema, rewardInputSchema } from "@repo/schemas";
import { HeroService } from "@modules/hero/hero.service";
import { TaskService } from "@modules/task/task.service";
import { RewardService } from "@modules/reward/reward.service";

const idParam = z.object({ id: z.string().uuid() });

export default async function rewardRoutes(fastify: FastifyInstance) {
  const service = new RewardService(new TaskService(new HeroService()));

  fastify.addHook("preHandler", fastify.authenticate);

  fastify.get(
    "/exchanges",
    { schema: { tags: ["Rewards"] } },
    async (request) => service.history(request.currentUser!.id),
  );
  fastify.get("/", { schema: { tags: ["Rewards"] } }, async (request) =>
    service.list(request.currentUser!.id),
  );
  fastify.post("/", { schema: { tags: ["Rewards"] } }, async (request) => {
    const body = rewardInputSchema.parse(request.body);
    await service.create(
      request.currentUser!.id,
      body,
      z.string().uuid().optional().parse(request.headers["idempotency-key"]),
    );
    return {};
  });
  fastify.post(
    "/:id/claim",
    { schema: { tags: ["Rewards"] } },
    async (request) => {
      const { id } = idParam.parse(request.params);
      const body = claimSchema.parse(request.body);
      return service.claim(request.currentUser!.id, id, body.exchangeId);
    },
  );
}
