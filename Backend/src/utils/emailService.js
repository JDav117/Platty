const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number.parseInt(process.env.SMTP_PORT, 10) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// El plan gratis de Render bloquea los puertos SMTP (25, 465 y 587). Con
// BREVO_API_KEY el correo sale por la API HTTPS de Brevo, que no se bloquea;
// sin ella se usa SMTP (Gmail en desarrollo).
const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

const enviarPorBrevo = async ({ to, subject, html, text }, { fetchImpl = fetch, timeoutMs = 15000 } = {}) => {
  const res = await fetchImpl(BREVO_URL, {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'Platty', email: process.env.EMAIL_FROM },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    let detalle = '';
    try { detalle = (await res.json()).message || ''; } catch { /* sin cuerpo */ }
    throw new Error(`Brevo respondió ${res.status}${detalle ? `: ${detalle}` : ''}`);
  }
  return res.json().catch(() => ({}));
};

// Colores de la identidad: petróleo para la marca, mango para la acción con
// texto azul noche (el blanco sobre mango no llega al contraste mínimo).
const C = { brand: '#0F766E', accent: '#FBBF24', ink: '#172033', muted: '#3D4A63', paper: '#FFFBF5', line: '#EFE4D2' };

const layout = (titulo, cuerpo) => `
<!doctype html>
<html lang="es">
  <body style="margin:0;padding:24px;background:${C.paper};font-family:Arial,Helvetica,sans-serif;color:${C.ink};">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid ${C.line};border-radius:16px;padding:32px;">
      <p style="margin:0 0 24px;font-size:22px;font-weight:800;color:${C.brand};">Platty</p>
      <h1 style="margin:0 0 16px;font-size:22px;line-height:1.25;color:${C.ink};">${titulo}</h1>
      ${cuerpo}
      <p style="margin:32px 0 0;font-size:12px;color:${C.muted};">Platty. Cocina, postea y saborea.</p>
    </div>
  </body>
</html>`;

const sendEmail = async (mensaje, opciones) => {
  if (process.env.BREVO_API_KEY) return enviarPorBrevo(mensaje, opciones);
  const { to, subject, html, text } = mensaje;
  return transporter.sendMail({
    from: `"Platty" <${process.env.EMAIL_FROM}>`,
    to,
    subject,
    html,
    text,
  });
};

const sendPasswordResetEmail = async (email, resetToken) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const resetLink = `${frontendUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;

  return sendEmail({
    to: email,
    subject: 'Recupera tu contraseña de Platty',
    text: `Para crear una contraseña nueva abre este enlace (vence en 1 hora): ${resetLink}\n\nSi no lo pediste, ignora este mensaje.`,
    html: layout('Recupera tu contraseña', `
      <p style="margin:0 0 16px;line-height:1.55;color:${C.muted};">Pediste crear una contraseña nueva. El enlace vence en una hora.</p>
      <a href="${resetLink}" style="display:inline-block;padding:12px 24px;background:${C.accent};color:${C.ink};text-decoration:none;border-radius:12px;font-weight:700;">Crear contraseña nueva</a>
      <p style="margin:24px 0 0;line-height:1.55;color:${C.muted};font-size:14px;">Si no lo pediste, ignora este correo: tu contraseña sigue igual.</p>
    `),
  });
};

const sendOtpEmail = async (email, otpCode) => sendEmail({
  to: email,
  subject: `${otpCode} es tu código de Platty`,
  text: `Tu código de verificación es ${otpCode}. Vence en 10 minutos.`,
  html: layout('Tu código de verificación', `
    <p style="margin:0 0 16px;line-height:1.55;color:${C.muted};">Escríbelo en Platty para confirmar tu correo. Vence en 10 minutos.</p>
    <p style="margin:0 0 16px;font-size:36px;font-weight:800;letter-spacing:8px;color:${C.ink};background:${C.paper};border:1px solid ${C.line};border-radius:12px;padding:16px 24px;display:inline-block;font-family:'Courier New',monospace;">${otpCode}</p>
    <p style="margin:0;line-height:1.55;color:${C.muted};font-size:14px;">Si no creaste una cuenta en Platty, ignora este correo.</p>
  `),
});

module.exports = { sendEmail, sendPasswordResetEmail, sendOtpEmail };
