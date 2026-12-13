import fp from "fastify-plugin";
import fastifyCors from "@fastify/cors";
import { corsCredentials, corsOriginList } from "@config/cors.config";

export default fp(async function (fastify) {
  await fastify.register(fastifyCors, {
    origin: corsOriginList,
    credentials: corsCredentials,
  });
});
