import { Injectable, Logger } from "@nestjs/common";
import nodemailer, { type Transporter } from "nodemailer";

type MailConfig = {
  fromName: string;
  host: string;
  pass: string;
  port: number;
  secure: boolean;
  to: string;
  user: string;
};

type ContactNotificationInput = {
  context: string;
  createdAt: Date;
  mail: string;
  name: string;
  reason: string;
  uuid: string;
};

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly config = this.resolveConfig();
  private readonly transporter: Transporter | null = this.config
    ? nodemailer.createTransport({
        auth: {
          pass: this.config.pass,
          user: this.config.user,
        },
        host: this.config.host,
        port: this.config.port,
        secure: this.config.secure,
      })
    : null;
  private missingConfigWarningShown = false;

  async sendContactNotification(input: ContactNotificationInput) {
    if (!this.config || !this.transporter) {
      this.warnMissingConfigOnce();
      return { ok: false as const, skipped: true as const };
    }

    try {
      await this.transporter.sendMail({
        from: `"${this.config.fromName}" <${this.config.user}>`,
        html: this.getMessageHtml(input),
        replyTo: input.mail,
        subject: `[Contacto Web] ${input.reason}`,
        text: this.getMessageText(input),
        to: this.config.to,
      });

      return { ok: true as const };
    } catch (error) {
      this.logger.error(
        `No se pudo enviar el email del mensaje de contacto ${input.uuid}.`,
        error instanceof Error ? error.stack : undefined,
      );

      return { ok: false as const, skipped: false as const };
    }
  }

  private resolveConfig(): MailConfig | null {
    const host = process.env.MAIL_HOST?.trim() ?? "";
    const user = process.env.MAIL_USER?.trim() ?? "";
    const pass = process.env.MAIL_PASS?.trim() ?? "";
    const to = process.env.MAIL_TO?.trim() || user;

    if (!host || !user || !pass || !to) {
      return null;
    }

    return {
      fromName: process.env.MAIL_FROM_NAME?.trim() || "Formulario Web",
      host,
      pass,
      port: parseNumberEnv(process.env.MAIL_PORT, 465),
      secure: parseBooleanEnv(process.env.MAIL_SECURE, true),
      to,
      user,
    };
  }

  private warnMissingConfigOnce() {
    if (this.missingConfigWarningShown) {
      return;
    }

    this.logger.warn(
      "SMTP no configurado por completo. Defini MAIL_HOST, MAIL_PORT, MAIL_SECURE, MAIL_USER y MAIL_PASS para habilitar emails de contacto. MAIL_TO es opcional y usa MAIL_USER como fallback.",
    );
    this.missingConfigWarningShown = true;
  }

  private getMessageText(input: ContactNotificationInput) {
    return [
      "Nuevo mensaje desde el formulario de contacto",
      `ID: ${input.uuid}`,
      `Fecha: ${input.createdAt.toISOString()}`,
      `Nombre: ${input.name}`,
      `Email: ${input.mail}`,
      `Asunto: ${input.reason}`,
      "",
      input.context,
    ].join("\n");
  }

  private getMessageHtml(input: ContactNotificationInput) {
    const escapedContext = escapeHtml(input.context).replaceAll("\n", "<br />");

    return `
      <div style="font-family: Arial, sans-serif; color: #111827; line-height: 1.6;">
        <h2 style="margin-bottom: 16px;">Nuevo mensaje desde el formulario de contacto</h2>
        <p><strong>ID:</strong> ${escapeHtml(input.uuid)}</p>
        <p><strong>Fecha:</strong> ${escapeHtml(input.createdAt.toISOString())}</p>
        <p><strong>Nombre:</strong> ${escapeHtml(input.name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(input.mail)}</p>
        <p><strong>Asunto:</strong> ${escapeHtml(input.reason)}</p>
        <p><strong>Mensaje:</strong><br />${escapedContext}</p>
      </div>
    `.trim();
  }
}

function parseBooleanEnv(value: string | undefined, fallback: boolean) {
  if (!value) {
    return fallback;
  }

  return value.trim().toLowerCase() === "true";
}

function parseNumberEnv(value: string | undefined, fallback: number) {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
