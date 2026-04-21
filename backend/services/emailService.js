const nodemailer = require('nodemailer');

// Re-use transporter across requests (connection pooling)
let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host:   process.env.SMTP_HOST || 'smtp.gmail.com',
    port:   parseInt(process.env.SMTP_PORT) || 587,
    secure: false, // true for port 465, false for 587 (STARTTLS)
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS, // Gmail App Password
    },
  });
  return transporter;
};

const sendEmail = async (to, subject, html) => {
  await getTransporter().sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
  });
};

const sendOtpEmail = async (to, otp) => {
  const appName     = process.env.APP_NAME || 'MyWorkspace';
  const expiresMin  = process.env.OTP_EXPIRES_MINUTES || 10;

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:#0f0f0f;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f0f0f;padding:48px 0;">
    <tr><td align="center">
      <table width="480" cellpadding="0" cellspacing="0"
             style="background:#1a1a1a;border-radius:16px;border:1px solid #2a2a2a;overflow:hidden;">

        <!-- Header -->
        <tr><td style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:32px;text-align:center;">
          <h1 style="margin:0;font-size:28px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">${appName}</h1>
          <p style="margin:8px 0 0;font-size:14px;color:rgba(255,255,255,0.8);">Email Verification</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="padding:40px 36px;">
          <p style="margin:0 0 24px;font-size:16px;color:#a0a0a0;line-height:1.6;">
            Enter the code below to verify your email and activate your account.
            This code expires in <strong style="color:#ffffff;">${expiresMin} minutes</strong>.
          </p>

          <!-- OTP Code Block -->
          <div style="background:#111111;border:1px solid #2a2a2a;border-radius:12px;
                      padding:28px;text-align:center;margin:0 0 28px;">
            <p style="margin:0 0 8px;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#555;">
              Your verification code
            </p>
            <span style="font-size:48px;font-weight:800;letter-spacing:16px;color:#ffffff;
                         font-family:'Courier New',monospace;">
              ${otp}
            </span>
          </div>

          <p style="margin:0;font-size:13px;color:#555;line-height:1.6;">
            If you didn't request this, you can safely ignore this email.<br/>
            Never share this code with anyone — ${appName} will never ask for it.
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="padding:20px 36px;border-top:1px solid #222;text-align:center;">
          <p style="margin:0;font-size:12px;color:#444;">
            © ${new Date().getFullYear()} ${appName} · All rights reserved
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;

  await sendEmail(to, `${otp} is your ${appName} verification code`, html);
};

module.exports = { sendEmail, sendOtpEmail };
