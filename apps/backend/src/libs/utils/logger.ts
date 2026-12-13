import pino from "pino";
import { AppConfig } from "@config/app.config";

const dev = AppConfig.APP_ENV === "development";

export const logger = pino({
  level: AppConfig.LOG_LEVEL,
  redact: {
    paths: [
      "password",
      "req.headers.cookie",
      "req.headers.authorization",
      "*.password",
      "*.passwordHash",
      "*.token",
      "*.tokenHash",
      "*.code",
    ],
    censor: "[secure]",
  },
  ...(dev
    ? {
        transport: {
          target: "pino-pretty",
          options: { translateTime: "SYS:HH:MM:ss", ignore: "pid,hostname" },
        },
      }
    : {}),
});
