import { calendarZone } from "@utils/date";
import fastify from "fastify";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import { fastifyJwt } from "@fastify/jwt";
import { fastifyAutoload } from "@fastify/autoload";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { logger } from "@utils/logger";
import { AppConfig } from "@config/app.config";
import type { ISessionService } from "@modules/auth/auth.types";

const __dirname = dirname(fileURLToPath(import.meta.url));

declare module "fastify" {
  interface FastifyInstance {
    sessionService: ISessionService;
  }
}

export const createAppInstance = (sessionService: ISessionService) => {
  const app = fastify({
    loggerInstance: logger,
    trustProxy: "127.0.0.1",
    pluginTimeout: 60000,
  }).withTypeProvider<ZodTypeProvider>();

  app.decorate("sessionService", sessionService);
  app.addHook("onRequest", (request, _reply, next) => {
    const zone = request.headers["x-time-zone"];
    if (typeof zone !== "string") return next();
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
    } catch {
      return next();
    }
    calendarZone.run(zone, next);
  });

  app.register(fastifyJwt, {
    secret: AppConfig.BACKEND_JWT_SECRET,
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.register(fastifyAutoload, {
    dir: join(__dirname, "./libs/plugins/app"),
    cascadeHooks: true,
    autoHooks: true,
  });

  app.register(fastifyAutoload, {
    dir: join(__dirname, "./libs/plugins/externals"),
    cascadeHooks: true,
    autoHooks: true,
  });

  app.register(fastifyAutoload, {
    dir: join(__dirname, "./routes"),
    cascadeHooks: true,
    autoHooks: true,
    autoHooksPattern: /^[_.]?(auto_?)?hooks(?:\.ts|\.js)$/iu,
    options: {
      prefix: AppConfig.BACKEND_API_PREFIX,
    },
  });

  return app;
};
