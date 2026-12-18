import nodemailer from "nodemailer";
import { MailConfig } from "@config/mail.config";
import { HttpError } from "@error";
import { logger } from "@utils/logger";

const transporter = nodemailer.createTransport({
  host: MailConfig.MAIL_HOST,
  port: MailConfig.MAIL_PORT,
  secure: MailConfig.MAIL_SECURE === "true",
  connectionTimeout: 10000,
  socketTimeout: 20000,
  requireTLS: Boolean(MailConfig.MAIL_USER),
  auth: MailConfig.MAIL_USER
    ? { user: MailConfig.MAIL_USER, pass: MailConfig.MAIL_PASSWORD }
    : undefined,
});

/** При отказе SMTP пользователь должен иметь возможность повторить регистрацию. */
export async function sendMail(
  to: string,
  subject: string,
  html: string,
): Promise<void> {
  try {
    await transporter.sendMail({
      from: MailConfig.MAIL_FROM,
      to,
      subject,
      html,
    });
  } catch (error) {
    logger.error(
      { code: (error as { code?: string }).code },
      "Не удалось отправить письмо",
    );
    throw new HttpError(
      "Не удалось отправить код на почту. Повтори попытку позже.",
      503,
    );
  }
}
