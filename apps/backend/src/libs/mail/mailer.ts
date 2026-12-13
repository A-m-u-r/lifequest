import nodemailer from "nodemailer";
import { MailConfig } from "@config/mail.config";
import { logger } from "@utils/logger";

const transporter = nodemailer.createTransport({
  host: MailConfig.MAIL_HOST,
  port: MailConfig.MAIL_PORT,
  secure: MailConfig.MAIL_SECURE === "true",
});

/** Отправка письма; ошибки не роняют запрос — только логируются. */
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
    logger.error({ err: error, to }, "Не удалось отправить письмо");
  }
}
