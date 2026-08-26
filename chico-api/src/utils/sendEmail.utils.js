import nodemailer from "nodemailer";

// Transport configurável por env. Troque facilmente por Resend/SendGrid
// implementando a mesma função sendPasswordResetEmail.
const createTransport = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

export const sendPasswordResetEmail = async (to, rawToken) => {
  const baseUrl =
    process.env.APP_RESET_URL || "https://app.chico.com/reset-password";
  const resetUrl = `${baseUrl}?token=${rawToken}`;

  const transport = createTransport();
  await transport.sendMail({
    from: process.env.MAIL_FROM || '"Chico" <no-reply@chico.com>',
    to,
    subject: "Redefinição de senha — Chico",
    text:
      `Recebemos um pedido para redefinir sua senha.\n\n` +
      `Acesse o link a seguir (expira em 30 minutos):\n${resetUrl}\n\n` +
      `Se não foi você, ignore este e-mail.`,
    html:
      `<p>Recebemos um pedido para redefinir sua senha.</p>` +
      `<p><a href="${resetUrl}">Clique aqui para redefinir</a> ` +
      `(o link expira em 30 minutos).</p>` +
      `<p>Se não foi você, ignore este e-mail.</p>`,
  });
};
