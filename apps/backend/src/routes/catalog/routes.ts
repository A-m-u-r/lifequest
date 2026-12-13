import type { FastifyInstance } from "fastify";
import { CatalogService } from "@modules/catalog/catalog.service";

export default async function catalogRoutes(fastify: FastifyInstance) {
  const service = new CatalogService();

  fastify.get("/heroes", { schema: { tags: ["Catalog"] } }, async () =>
    service.heroOptions(),
  );
  fastify.get("/spheres", { schema: { tags: ["Catalog"] } }, async () =>
    service.sphereList(),
  );
  fastify.get("/templates", { schema: { tags: ["Catalog"] } }, async () =>
    service.templateList(),
  );
}
