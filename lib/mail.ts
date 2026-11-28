import { accessSync, constants } from "node:fs";
import { delimiter, join } from "node:path";
import nodemailer, { type SendMailOptions } from "nodemailer";

type Environment = Record<string, string | undefined>;
type IsExecutable = (path: string) => boolean;

export class MailTransportUnavailableError extends Error {
  constructor() {
    super("Good Meals: no executable Sendmail service is available to the Node.js app.");
    this.name = "MailTransportUnavailableError";
  }
}

function isExecutable(path: string): boolean {
  try { accessSync(path, constants.X_OK); return true; }
  catch { return false; }
}

export function createMailTransport(env: Environment, checkExecutable: IsExecutable = isExecutable) {
  if (env.SMTP_HOST?.trim()) {
    const port = Number(env.SMTP_PORT || 465);
    return nodemailer.createTransport({
      host: env.SMTP_HOST.trim(),
      port,
      secure: env.SMTP_SECURE ? env.SMTP_SECURE === "true" : port === 465,
      requireTLS: true,
      auth: env.SMTP_USER && env.SMTP_PASS ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 10000,
    });
  }

  // PHP mail() uses the hosting server's local mail service. Reuse it without
  // requiring mailbox credentials when the Node.js runtime has access to it.
  const candidates = env.SENDMAIL_PATH?.trim() ? [env.SENDMAIL_PATH.trim()] : [
    "/usr/sbin/sendmail", "/usr/lib/sendmail", "/usr/bin/sendmail",
    ...(env.PATH || "").split(delimiter).filter(Boolean).map(directory => join(directory, "sendmail")),
  ];
  const path = [...new Set(candidates)].find(checkExecutable);
  if (!path) throw new MailTransportUnavailableError();
  return nodemailer.createTransport({ sendmail: true, path, newline: "unix" });
}

export function createMailSender(env: Environment) {
  let transport: ReturnType<typeof createMailTransport> | undefined;
  return async (mail: SendMailOptions): Promise<unknown> => {
    // Resolve lazily: pages and CAPTCHA configuration must work without mail.
    transport ??= createMailTransport(env);
    return transport.sendMail(mail);
  };
}
