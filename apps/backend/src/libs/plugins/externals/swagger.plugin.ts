import fp from "fastify-plugin";
import fastifySwagger from "@fastify/swagger";
import { jsonSchemaTransform } from "fastify-type-provider-zod";
import ScalarApiReference from "@scalar/fastify-api-reference";
import { AppConfig } from "@config/app.config";

export default fp(async function (fastify) {
  await fastify.register(fastifySwagger, {
    openapi: {
      info: { title: AppConfig.APP_NAME, version: "1.0.0" },
    },
    transform: jsonSchemaTransform,
  });

  await fastify.register(ScalarApiReference, {
    routePrefix: "/docs",
    configuration: { title: AppConfig.APP_NAME, theme: "fastify" },
  });
});
