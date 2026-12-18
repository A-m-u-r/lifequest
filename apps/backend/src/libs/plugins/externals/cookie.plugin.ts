import { AppConfig } from "@config/app.config";
import fp from "fastify-plugin";
import fastifyCookie from "@fastify/cookie";

export default fp(async function (fastify) {
  await fastify.register(fastifyCookie, {
    secret: AppConfig.BACKEND_JWT_SECRET,
  });
});
