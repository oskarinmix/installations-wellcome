// Server-only SMTP mailer. Configure with SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM.
import "server-only";
import nodemailer from "nodemailer";

export type SendInviteResult =
  | { sent: true }
  | { sent: false; reason: "not_configured" | "failed"; link: string };

function smtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const from = process.env.MAIL_FROM?.trim();
  if (!host || !from) return null;
  const port = Number(process.env.SMTP_PORT) || 587;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  return {
    from,
    transport: {
      host,
      port,
      secure: port === 465,
      auth: user ? { user, pass: pass ?? "" } : undefined,
    },
  };
}

export function isMailerConfigured(): boolean {
  return smtpConfig() !== null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildInviteEmail(name: string, link: string) {
  const safeName = escapeHtml(name);
  const safeLink = escapeHtml(link);
  const subject = "Activa tu cuenta en la intranet de Wellcomm";
  const text = [
    `Hola ${name},`,
    "",
    "Te invitaron a la intranet de Wellcomm. Para activar tu cuenta y crear tu contraseña, abre este enlace:",
    "",
    link,
    "",
    "El enlace vence en 72 horas y solo se puede usar una vez.",
    "Si no esperabas esta invitación, ignora este correo.",
    "",
    "Wellcomm",
  ].join("\n");
  const html = `<!DOCTYPE html>
<html lang="es">
  <body style="margin:0;padding:24px;background:#f6f6f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Arial,sans-serif;color:#27272a;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center">
        <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;width:100%;background:#ffffff;border:1px solid #e4e4e7;border-radius:8px;">
          <tr><td style="padding:24px 28px 8px;font-size:13px;font-weight:600;">Wellcomm</td></tr>
          <tr><td style="padding:8px 28px 0;font-size:18px;font-weight:600;line-height:1.3;">Activa tu cuenta</td></tr>
          <tr><td style="padding:12px 28px 0;font-size:14px;line-height:1.55;">
            Hola ${safeName}, te invitaron a la intranet de Wellcomm. Para activar tu cuenta y crear tu contraseña, usa el siguiente botón.
          </td></tr>
          <tr><td style="padding:20px 28px 4px;">
            <a href="${safeLink}" style="display:inline-block;background:#2f54eb;color:#ffffff;text-decoration:none;font-size:14px;font-weight:500;padding:9px 16px;border-radius:6px;">Activar cuenta</a>
          </td></tr>
          <tr><td style="padding:16px 28px 0;font-size:12px;line-height:1.55;color:#71717a;">
            Si el botón no funciona, copia este enlace en tu navegador:<br />
            <span style="word-break:break-all;color:#3f3f46;">${safeLink}</span>
          </td></tr>
          <tr><td style="padding:16px 28px 24px;font-size:12px;line-height:1.55;color:#71717a;">
            El enlace vence en 72 horas y solo se puede usar una vez. Si no esperabas esta invitación, ignora este correo.
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
  return { subject, text, html };
}

/**
 * Sends the invitation email. Never throws: when SMTP is not configured or sending
 * fails, it returns the link so the admin can share it manually.
 */
export async function sendInviteEmail({
  to,
  name,
  link,
}: {
  to: string;
  name: string;
  link: string;
}): Promise<SendInviteResult> {
  const config = smtpConfig();
  if (!config) return { sent: false, reason: "not_configured", link };
  try {
    const transporter = nodemailer.createTransport(config.transport);
    const { subject, text, html } = buildInviteEmail(name, link);
    await transporter.sendMail({ from: config.from, to, subject, text, html });
    return { sent: true };
  } catch (err) {
    console.error("[MAILER] Failed to send invite email:", err instanceof Error ? err.message : err);
    return { sent: false, reason: "failed", link };
  }
}
