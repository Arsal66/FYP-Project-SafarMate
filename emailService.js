/**
 * Email Service — pluggable provider strategy.
 *
 * Set EMAIL_PROVIDER in .env to one of: smtp | sendgrid | resend
 * Each provider implements the same send(to, subject, html) interface.
 */

const nodemailer = require('nodemailer');

// ── SMTP (Nodemailer) — works with Gmail, Outlook, Mailtrap, etc. ──
const sendViaSMTP = async (to, subject, html) => {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
  });
};

// ── SendGrid ──────────────────────────────────────────────────
const sendViaSendGrid = async (to, subject, html) => {
  const sgMail = require('@sendgrid/mail'); // npm install @sendgrid/mail
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  await sgMail.send({ to, from: process.env.EMAIL_FROM, subject, html });
};

// ── Resend ────────────────────────────────────────────────────
const sendViaResend = async (to, subject, html) => {
  const { Resend } = require('resend'); // npm install resend
  const resend = new Resend(process.env.RESEND_API_KEY);
  await resend.emails.send({ from: process.env.EMAIL_FROM, to, subject, html });
};

// ── Provider router ───────────────────────────────────────────
const sendEmail = async (to, subject, html) => {
  const provider = (process.env.EMAIL_PROVIDER || 'smtp').toLowerCase();

  switch (provider) {
    case 'sendgrid': return sendViaSendGrid(to, subject, html);
    case 'resend':   return sendViaResend(to, subject, html);
    case 'smtp':
    default:         return sendViaSMTP(to, subject, html);
  }
};

// ── OTP email template ────────────────────────────────────────
const sendOtpEmail = async (to, otp) => {
  const appName = process.env.APP_NAME || 'MyWorkspace';
  const subject = `Your ${appName} verification code`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8"/>
      <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
    </head>
    <body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 0;">
        <tr><td align="center">
          <table width="520" cellpadding="0" cellspacing="0"
                 style="background:#ffffff;border-radius:12px;padding:40px;
                        box-shadow:0 2px 8px rgba(0,0,0,.08);">
            <tr><td>
              <h2 style="margin:0 0 8px;font-size:22px;color:#111827;">${appName}</h2>
              <p style="margin:0 0 24px;font-size:15px;color:#6b7280;">
                Use the code below to verify your email address.<br/>
                This code expires in <strong>${process.env.OTP_EXPIRES_MINUTES || 10} minutes</strong>.
              </p>

              <!-- OTP block -->
              <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;
                          padding:24px;text-align:center;margin-bottom:24px;">
                <span style="font-size:40px;font-weight:700;letter-spacing:12px;color:#111827;
                             font-family:'Courier New',monospace;">
                  ${otp}
                </span>
              </div>

              <p style="margin:0 0 8px;font-size:13px;color:#9ca3af;">
                If you did not request this, you can safely ignore this email.<br/>
                Do <strong>not</strong> share this code with anyone.
              </p>

              <hr style="border:none;border-top:1px solid #f3f4f6;margin:24px 0;"/>
              <p style="margin:0;font-size:12px;color:#d1d5db;text-align:center;">
                © ${new Date().getFullYear()} ${appName}
              </p>
            </td></tr>
          </table>
        </td></tr>
      </table>
    </body>
    </html>
  `;

  await sendEmail(to, subject, html);
};

module.exports = { sendEmail, sendOtpEmail };
