import "dotenv/config";
import { cleanEnv, num, str } from "envalid";

export const Config = cleanEnv(process.env, {
  DATABASE_URL: str({
    default: "postgresql://lifequest:lifequest_dev@localhost:5434/lifequest",
  }),
  DB_POOL_MIN: num({ default: 2 }),
  DB_POOL_MAX: num({ default: 10 }),
});
