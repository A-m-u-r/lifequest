import { db } from "@repo/database";
import { createAppInstance } from "./app";
import { SessionService } from "@modules/auth/session.service";
import { AppConfig } from "@config/app.config";

const sessionService = new SessionService(db);
const app = createAppInstance(sessionService);

const start = async () => {
  try {
    await app.listen({
      port: AppConfig.BACKEND_PORT,
      host: AppConfig.BACKEND_HOST,
    });
    app.log.info(`Сервер слушает порт ${AppConfig.BACKEND_PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

const gracefulShutdown = async (signal: string) => {
  app.log.info(`Получен сигнал ${signal}, останавливаюсь…`);
  try {
    await app.close();
    process.exit(0);
  } catch {
    app.log.error("Ошибка при остановке, форсирую выход");
    process.exit(1);
  }
};

process.on("SIGTERM", () => void gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => void gracefulShutdown("SIGINT"));

process.on("uncaughtException", (err) => {
  app.log.error({ err }, "Неперехваченное исключение");
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  app.log.error({ reason }, "Необработанный promise");
  process.exit(1);
});

void start();
