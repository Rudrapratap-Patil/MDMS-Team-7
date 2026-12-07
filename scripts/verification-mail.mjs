import nodemailer from "nodemailer";

export function verificationEmail(mail) {
  const address = new URL(mail.link, process.env.MDMS_APP_URL || "http://127.0.0.1:5173");
  return {
    from: process.env.MDMS_MAIL_FROM,
    to: mail.to,
    subject: mail.subject,
    text: mail.body + "\nReview the request: " + address,
    html: "<p>" + mail.body + "</p><p><a href=\"" + address + "?choice=accept\">Accept</a> &nbsp; <a href=\"" + address + "?choice=reject\">Reject</a></p>",
  };
}

export async function deliverVerification(mail) {
  if (!process.env.MDMS_SMTP_URL || !process.env.MDMS_MAIL_FROM) return "Local preview only";
  try {
    await nodemailer.createTransport(process.env.MDMS_SMTP_URL).sendMail(verificationEmail(mail));
    return "Sent to mail server";
  } catch {
    return "Email delivery failed";
  }
}
