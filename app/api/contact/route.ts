import { createContactHandler } from "@/lib/contact";
import { createMailSender } from "@/lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handler = createContactHandler({
  env: process.env,
  fetch: (...args) => fetch(...args),
  sendMail: createMailSender(process.env),
});

export const GET = handler;
export const POST = handler;
