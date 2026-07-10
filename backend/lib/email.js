// Two ways to send email, tried in order:
//  1. Resend (HTTP API, RESEND_API_KEY) — works everywhere, including hosts
//     like Render's free tier that block outbound SMTP ports.
//  2. SMTP via nodemailer — simplest for local development if you'd rather
//     use a Gmail App Password than sign up for another service.
// Whichever is configured first wins; if neither is, isEmailConfigured()
// returns false so callers can fail clearly instead of pretending to send.

function isEmailConfigured() {
  if (process.env.RESEND_API_KEY) return true;
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  return Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS);
}

async function sendViaResend({ to, subject, text }) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "CAT Prep Tracker <onboarding@resend.dev>",
      to,
      subject,
      text,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Resend send failed: ${response.status} ${body}`);
  }
}

async function sendViaSmtp({ to, subject, text }) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM } = process.env;

  const nodemailer = require("nodemailer");
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  await transporter.sendMail({
    from: EMAIL_FROM || SMTP_USER,
    to,
    subject,
    text,
  });
}

async function sendEmail({ to, subject, text }) {
  if (process.env.RESEND_API_KEY) {
    return sendViaResend({ to, subject, text });
  }

  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    return sendViaSmtp({ to, subject, text });
  }

  const err = new Error("No email channel configured");
  err.code = "CHANNEL_NOT_CONFIGURED";
  throw err;
}

module.exports = { sendEmail, isEmailConfigured };
