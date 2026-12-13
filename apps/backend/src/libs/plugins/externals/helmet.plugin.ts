import fp from "fastify-plugin";
import fastifyHelmet from "@fastify/helmet";

export default fp(async function (fastify) {
  await fastify.register(fastifyHelmet, {
    contentSecurityPolicy: false,
  });
});
