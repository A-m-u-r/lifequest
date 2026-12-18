import type { FastifyInstance } from "fastify";
import {
  partyView,
  partyAction,
  partyCommand,
} from "@modules/party/party.service";
export default async function partyRoutes(app: FastifyInstance) {
  app.addHook("preHandler", app.authenticate);
  app.get("/", async (request) => partyView(request.currentUser!.id));
  app.post("/", async (request) => {
    const result = await partyAction(
      request.currentUser!.id,
      partyCommand.parse(request.body),
    );
    return result ?? {};
  });
}
