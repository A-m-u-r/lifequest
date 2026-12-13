import type { FastifyInstance } from "fastify";
import { notificationsSchema } from "@repo/schemas";
import { HeroService } from "@modules/hero/hero.service";
import { TaskService } from "@modules/task/task.service";
import { SettingsService } from "@modules/settings/settings.service";

export default async function settingsRoutes(fastify: FastifyInstance) {
  const service = new SettingsService(
    new HeroService(),
    new TaskService(new HeroService()),
  );

  fastify.addHook("preHandler", fastify.authenticate);

  fastify.get(
    "/notifications",
    { schema: { tags: ["Settings"] } },
    async (request) => service.notifications(request.currentUser!.id),
  );
  fastify.patch(
    "/notifications",
    { schema: { tags: ["Settings"] } },
    async (request) => {
      const body = notificationsSchema.parse(request.body);
      await service.saveNotifications(request.currentUser!.id, body);
      return {};
    },
  );
}
