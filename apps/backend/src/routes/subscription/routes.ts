import type { FastifyInstance } from "fastify";
import { SubscriptionService } from "@modules/subscription/subscription.service";

export default async function subscriptionRoutes(fastify: FastifyInstance) {
  const service = new SubscriptionService();

  fastify.get("/plans", { schema: { tags: ["Subscription"] } }, async () =>
    service.listPlans(),
  );
}
