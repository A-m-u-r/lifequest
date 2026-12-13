import type { FastifyInstance } from "fastify";
import { HeroService } from "@modules/hero/hero.service";
import { TaskService } from "@modules/task/task.service";
import { SettingsService } from "@modules/settings/settings.service";
import { UserDataController } from "@modules/user-data/user-data.controller";
import { SessionService } from "@modules/auth/session.service";
import { db } from "@repo/database";

export default async function userRoutes(fastify: FastifyInstance) {
  const settings = new SettingsService(
    new HeroService(),
    new TaskService(new HeroService()),
  );
  const controller = new UserDataController(settings);
  const sessions = new SessionService(db);

  fastify.addHook("preHandler", fastify.authenticate);

  fastify.get("/me/export", { schema: { tags: ["Users"] } }, controller.export);
  fastify.patch("/me", { schema: { tags: ["Users"] } }, controller.rename);
  fastify.delete(
    "/me",
    { schema: { tags: ["Users"] } },
    async (request, reply) => {
      await controller.remove(request);
      await sessions.destroy(request);
      void reply.clearCookie("lifequest_session", { path: "/" });
      return {};
    },
  );
}
