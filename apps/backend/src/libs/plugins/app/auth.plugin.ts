import fp from "fastify-plugin";
import type { FastifyReply, FastifyRequest } from "fastify";
import { UnauthorizedError } from "@error/unauthorized.error";
import { ForbiddenError } from "@error/forbidden.error";
import type { UserRole } from "@modules/auth/auth.types";

export interface ICurrentUser {
  id: string;
  role: UserRole;
}

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => Promise<void>;
    authorize: (
      ...roles: UserRole[]
    ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
  interface FastifyRequest {
    currentUser?: ICurrentUser;
  }
}

/** Проверяет cookie-сессию и кладёт пользователя в request. */
export default fp(async function (fastify) {
  fastify.decorate("authenticate", async function (request: FastifyRequest) {
    const user = await fastify.sessionService.resolve(request);
    if (!user) throw new UnauthorizedError("Войдите в аккаунт.");
    request.currentUser = user;
  });

  fastify.decorate(
    "authorize",
    (...roles: UserRole[]) =>
      async function (request: FastifyRequest, _reply: FastifyReply) {
        await fastify.authenticate(request, _reply);
        const current = request.currentUser;
        if (!current || !roles.includes(current.role))
          throw new ForbiddenError("Недостаточно прав.");
      },
  );
});
