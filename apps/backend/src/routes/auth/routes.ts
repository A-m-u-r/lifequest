import type { FastifyInstance } from "fastify";
import { db } from "@repo/database";
import { AuthService } from "@modules/auth/auth.service";
import { AuthController } from "@modules/auth/auth.controller";
import { SessionService } from "@modules/auth/session.service";

export default async function authRoutes(fastify: FastifyInstance) {
  const sessionService = new SessionService(db);
  const controller = new AuthController(new AuthService(db), sessionService);

  fastify.get(
    "/me",
    {
      preHandler: fastify.authenticate,
      schema: { tags: ["Auth"] },
    },
    controller.me,
  );
  fastify.post(
    "/register",
    {
      config: { rateLimit: { max: 5, timeWindow: "10 minutes" } },
      schema: { tags: ["Auth"] },
    },
    controller.register,
  );
  fastify.post("/login", { schema: { tags: ["Auth"] } }, controller.login);
  fastify.post(
    "/verify",
    {
      config: { rateLimit: { max: 10, timeWindow: "10 minutes" } },
      schema: { tags: ["Auth"] },
    },
    controller.verify,
  );
  fastify.post(
    "/forgot-password",
    {
      config: { rateLimit: { max: 5, timeWindow: "10 minutes" } },
      schema: { tags: ["Auth"] },
    },
    controller.forgotPassword,
  );
  fastify.post(
    "/reset-password",
    { schema: { tags: ["Auth"] } },
    controller.resetPassword,
  );
  fastify.post(
    "/logout",
    { preHandler: fastify.authenticate, schema: { tags: ["Auth"] } },
    controller.logout,
  );
}
