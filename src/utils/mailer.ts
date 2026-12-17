import path from "node:path";
import nodemailer from "nodemailer";

const transporter = () =>
  nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

export async function sendInquiryEmail(data: Record<string, string>) {
  const { SMTP_USER, NOTIFY_EMAIL } = process.env;
  await transporter().sendMail({
    from: SMTP_USER,
    to: NOTIFY_EMAIL,
    replyTo: data.email,
    subject: `New inquiry from ${data.customerName}`,
    text: Object.entries(data).map(([key, value]) => `${key}: ${value}`).join("\n"),
  });
}

export async function sendResetCode(code: string) {
  const boxes = [...code]
    .map(
      (digit) =>
        `<td style="padding:0 3px"><div style="width:38px;line-height:48px;border:1px solid #b18a62;border-radius:6px;font-size:24px;font-weight:bold;text-align:center">${digit}</div></td>`,
    )
    .join("");

  await transporter().sendMail({
    from: `"Aadharshila Construction" <${process.env.SMTP_USER}>`,
    to: process.env.ADMIN_EMAIL,
    subject: "Your Aadharshila verification code",
    text: `Your code is ${code}. It expires in 2 minutes.`,
    html: `
      <div style="background:#f6f4ef;padding:24px 12px;font-family:Arial,sans-serif;color:#252622">
        <div style="max-width:420px;margin:auto;background:#fff;border-radius:12px;padding:28px 16px;text-align:center;border-top:5px solid #b18a62">
          <img src="cid:logo" alt="Aadharshila" width="110" />
          <h2 style="margin:16px 0 6px">Reset your password</h2>
          <p style="margin:0 0 20px;color:#666">Enter this code on the reset page.</p>
          <table role="presentation" align="center" cellpadding="0" cellspacing="0"><tr>${boxes}</tr></table>
          <p style="margin:20px 0 4px;color:#666;font-size:13px">Select to copy:</p>
          <div style="display:inline-block;background:#f6f4ef;padding:8px 18px;border-radius:6px;font:bold 22px monospace;letter-spacing:4px">${code}</div>
          <p style="margin:20px 0 0;color:#8f2f24;font-size:13px">Expires in 2 minutes.</p>
          <p style="color:#999;font-size:12px">If you didn't request this, ignore this email.</p>
        </div>
      </div>`,
    attachments: [{ filename: "logo.png", path: path.resolve("assets/logo.png"), cid: "logo" }],
  });
}