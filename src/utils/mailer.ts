import nodemailer from "nodemailer";

export async function sendInquiryEmail(data: Record<string, string>) {
  const { SMTP_USER, SMTP_PASS, NOTIFY_EMAIL } = process.env;
  if (!SMTP_USER || !SMTP_PASS || !NOTIFY_EMAIL) return;

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  await transporter.sendMail({
    from: SMTP_USER,
    to: NOTIFY_EMAIL,
    replyTo: data.email,
    subject: `New inquiry from ${data.customerName}`,
    text: Object.entries(data).map(([key, value]) => `${key}: ${value}`).join("\n"),
  });
}