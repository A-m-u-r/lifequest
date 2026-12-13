import type { FastifyInstance } from "fastify";
import { LegalService } from "@modules/legal/legal.service";

export default async function legalRoutes(fastify: FastifyInstance) {
  const service = new LegalService();

  fastify.get("/terms", { schema: { tags: ["Legal"] } }, async () =>
    service.document("terms"),
  );
  fastify.get("/privacy", { schema: { tags: ["Legal"] } }, async () =>
    service.document("privacy"),
  );
}
