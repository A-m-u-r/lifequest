import fp from "fastify-plugin";
import fastifyRateLimit from "@fastify/rate-limit";

export default fp(async function (fastify) {
  await fastify.register(fastifyRateLimit, {
    max: 300,
    timeWindow: "1 minute",
    errorResponseBuilder: () => ({
      message: "Слишком много запросов. Попробуйте позже.",
    }),
  });
});
