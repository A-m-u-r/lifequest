import "dotenv/config";
import { cleanEnv, num, str, url } from "envalid";

export const AppConfig = cleanEnv(process.env, {
  APP_NAME: str({ default: "LifeQuest" }),
  APP_ENV: str({
    choices: ["development", "staging", "production"],
    default: "development",
  }),
  LOG_LEVEL: str({
    choices: ["info", "warn", "debug"],
    default: "info",
  }),
  APP_TIMEZONE: str({ default: "Europe/Moscow" }),
  BACKEND_PORT: num({ default: 3000 }),
  BACKEND_HOST: str({ default: "0.0.0.0" }),
  BACKEND_URL: url({ default: "http://localhost:3000" }),
  BACKEND_PUBLIC_URL: url({ default: "http://localhost:3000" }),
  BACKEND_API_PREFIX: str({ default: "/api/v1" }),
  BACKEND_JWT_SECRET: str({ default: "lifequest-dev-jwt-secret" }),
  BACKEND_JWT_EXPIRES_IN: num({ default: 604800 }),
  VITE_URL: url({ default: "http://localhost:3001" }),
  SESSION_COOKIE_NAME: str({ default: "lifequest_session" }),
  SESSION_COOKIE_MAX_AGE: num({ default: 604800 }),
});
