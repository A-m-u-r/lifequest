import "dotenv/config";
import { cleanEnv, str } from "envalid";

const list = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export const CorsConfig = cleanEnv(process.env, {
  CORS_ORIGIN: str({
    default: "http://localhost:3001,http://localhost:5199",
    desc: "Список разрешённых origin через запятую",
  }),
  CORS_CREDENTIALS: str({ default: "true" }),
});

export const corsOriginList = list(CorsConfig.CORS_ORIGIN);
export const corsCredentials = CorsConfig.CORS_CREDENTIALS === "true";
