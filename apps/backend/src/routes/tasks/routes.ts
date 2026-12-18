import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  doneToggleSchema,
  taskInputSchema,
  todayQuerySchema,
} from "@repo/schemas";
import { HeroService } from "@modules/hero/hero.service";
import { TaskService } from "@modules/task/task.service";

const idParam = z.object({ id: z.string().uuid() });
const dateQuery = todayQuerySchema;
const listQuery = dateQuery.extend({
  kind: z.enum(["quest", "habit"]).optional(),
});

export default async function taskRoutes(fastify: FastifyInstance) {
  const service = new TaskService(new HeroService());

  fastify.addHook("preHandler", fastify.authenticate);

  fastify.get("/today", { schema: { tags: ["Tasks"] } }, async (request) => {
    const { date } = todayQuerySchema.parse(request.query);
    return service.today(request.currentUser!.id, date);
  });
  fastify.get("/", { schema: { tags: ["Tasks"] } }, async (request) => {
    const { kind, date } = listQuery.parse(request.query);
    return service.list(request.currentUser!.id, kind, date);
  });
  fastify.get("/:id", { schema: { tags: ["Tasks"] } }, async (request) => {
    const { id } = idParam.parse(request.params);
    const { date } = dateQuery.parse(request.query);
    return service.get(request.currentUser!.id, id, date);
  });
  fastify.post("/", { schema: { tags: ["Tasks"] } }, async (request) => {
    const body = taskInputSchema.parse(request.body);
    return service.create(
      request.currentUser!.id,
      body,
      z.string().uuid().optional().parse(request.headers["idempotency-key"]),
    );
  });
  fastify.patch("/:id", { schema: { tags: ["Tasks"] } }, async (request) => {
    const { id } = idParam.parse(request.params);
    const body = taskInputSchema.parse(request.body);
    return service.edit(request.currentUser!.id, id, body);
  });
  fastify.delete("/:id", { schema: { tags: ["Tasks"] } }, async (request) => {
    const { id } = idParam.parse(request.params);
    await service.remove(request.currentUser!.id, id);
    return {};
  });
  fastify.patch(
    "/:id/done",
    { schema: { tags: ["Tasks"] } },
    async (request) => {
      const { id } = idParam.parse(request.params);
      const body = doneToggleSchema.parse(request.body);
      return service.toggleDone(
        request.currentUser!.id,
        id,
        body.done,
        body.date,
      );
    },
  );
}
