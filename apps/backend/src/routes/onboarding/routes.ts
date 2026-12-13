import type { FastifyInstance } from "fastify";
import { db } from "@repo/database";
import { onboardingSchema } from "@repo/schemas";
import { AuthService } from "@modules/auth/auth.service";
import { OnboardingService } from "@modules/hero/onboarding.service";

export default async function onboardingRoutes(fastify: FastifyInstance) {
  const service = new OnboardingService(new AuthService(db));

  fastify.addHook("preHandler", fastify.authenticate);
  fastify.post("/", { schema: { tags: ["Onboarding"] } }, async (request) => {
    const body = onboardingSchema.parse(request.body);
    return service.complete(request.currentUser!.id, body);
  });
}
