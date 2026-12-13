import "dotenv/config";
import { cleanEnv, num, str } from "envalid";

export const MailConfig = cleanEnv(process.env, {
  MAIL_HOST: str({ default: "localhost" }),
  MAIL_PORT: num({ default: 1026 }),
  MAIL_SECURE: str({ default: "false" }),
  MAIL_FROM: str({ default: "LifeQuest <noreply@lifequest.dev>" }),
});
