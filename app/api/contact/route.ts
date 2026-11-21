import nodemailer from "nodemailer";
import { createContactHandler } from "@/lib/contact";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handler = createContactHandler({
  env: process.env,
  fetch: (...args) => fetch(...args),
  sendMail: async mail => {
    const port = Number(process.env.SMTP_PORT || 465);
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      requireTLS: true,
      auth: process.env.SMTP_USER && process.env.SMTP_PASS ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 10000,
    });
    return transport.sendMail(mail);
  },
});

export const GET = handler;
export const POST = handler;
