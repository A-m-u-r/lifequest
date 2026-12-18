import type { FastifyInstance } from "fastify";
import { vacationSchema } from "@repo/schemas";
import { StreakService } from "@modules/streak/streak.service";

export default async function streakRoutes(fastify: FastifyInstance) {
  const service = new StreakService();

  fastify.addHook("preHandler", fastify.authenticate);

  fastify.get("/", { schema: { tags: ["Streak"] } }, async (request) =>
    service.get(request.currentUser!.id),
  );
  fastify.post("/freeze", { schema: { tags: ["Streak"] } }, async (request) =>
    service.freeze(request.currentUser!.id),
  );
  fastify.post(
    "/vacation",
    { schema: { tags: ["Streak"] } },
    async (request) => {
      const body = vacationSchema.parse(request.body);
      return service.vacation(request.currentUser!.id, body.days);
    },
  );
  fastify.post(
    "/vacation/end",
    { schema: { tags: ["Streak"] } },
    async (request) => service.endVacation(request.currentUser!.id),
  );
  fastify.post(
    "/reduce-load",
    { schema: { tags: ["Streak"] } },
    async (request) => {
      await service.setReducedLoad(request.currentUser!.id, true);
      return service.get(request.currentUser!.id);
    },
  );
  fastify.post(
    "/restore-load",
    { schema: { tags: ["Streak"] } },
    async (request) => {
      await service.setReducedLoad(request.currentUser!.id, false);
      return service.get(request.currentUser!.id);
    },
  );
  fastify.post("/return", { schema: { tags: ["Streak"] } }, async (request) => {
    await service.acknowledgeReturn(request.currentUser!.id);
    return service.get(request.currentUser!.id);
  });
}
