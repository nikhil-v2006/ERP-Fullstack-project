const nodemailer = require("nodemailer");
const twilio = require("twilio");

function getMailer() {
  if (!process.env.SMTP_HOST) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined
  });
}

function getTwilioClient() {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) return null;
  return twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
}

async function sendEmail({ to, subject, message }) {
  const transporter = getMailer();
  if (!transporter) {
    return { status: "failed", error: "SMTP not configured" };
  }
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    text: message
  });
  return { status: "sent" };
}

async function sendSms({ to, message }) {
  const client = getTwilioClient();
  if (!client) {
    return { status: "failed", error: "Twilio not configured" };
  }
  await client.messages.create({
    body: message,
    from: process.env.TWILIO_FROM,
    to
  });
  return { status: "sent" };
}

module.exports = {
  sendEmail,
  sendSms
};
