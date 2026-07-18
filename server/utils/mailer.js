// server/utils/mailer.js
// Small nodemailer wrapper used for sending signup OTP emails.
// Reads SMTP config from env — see server/.env.example for the placeholder
// values. Real credentials should be filled in before this goes to prod.

const nodemailer = require('nodemailer')

let transporter = null

function getTransporter() {
  if (transporter) return transporter

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })

  return transporter
}

async function sendOtpEmail(email, otp) {
  const mailOptions = {
    from: process.env.SMTP_FROM || 'InternHub <no-reply@internhub.local>',
    to: email,
    subject: 'Your InternHub verification code',
    text: `Your InternHub verification code is ${otp}. It expires in ${process.env.OTP_EXPIRY_MINUTES || 10} minutes. If you didn't request this, you can ignore this email.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:420px;margin:0 auto;padding:24px;">
        <h2 style="color:#4F46E5;margin-bottom:4px;">InternHub</h2>
        <p style="color:#334155;font-size:14px;">Use the code below to verify your email address:</p>
        <div style="font-size:28px;font-weight:700;letter-spacing:6px;background:#F4F5F9;padding:16px;border-radius:10px;text-align:center;color:#0F1222;">${otp}</div>
        <p style="color:#64748B;font-size:12.5px;margin-top:16px;">This code expires in ${process.env.OTP_EXPIRY_MINUTES || 10} minutes. If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  }

  // In case SMTP credentials aren't configured yet (placeholder env vars),
  // don't crash the signup flow — log the OTP so local/dev testing still works.
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn(`⚠️  SMTP not configured — OTP for ${email} is: ${otp}`)
    return { simulated: true }
  }

  return getTransporter().sendMail(mailOptions)
}

module.exports = { sendOtpEmail }