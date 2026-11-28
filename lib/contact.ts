import { createHash } from "node:crypto";
import type { SendMailOptions } from "nodemailer";
import { MailTransportUnavailableError } from "./mail.ts";

type Environment = Record<string, string | undefined>;
type Dependencies = {
  env: Environment;
  fetch: typeof fetch;
  sendMail: (mail: SendMailOptions) => Promise<unknown>;
  now?: () => number;
};
type Submission = { name: string; email: string; phone: string; message: string };
const MAX_BODY_BYTES = 16384;
const unavailable = "El formulario no está disponible ahora mismo. Escríbenos a info@goodmeals.es.";
const invalidToken = "No se pudo verificar el formulario. Inténtalo de nuevo.";
const emailPattern = /^[^\s<>@\r\n]+@[^\s<>@\r\n]+\.[^\s<>@\r\n]+$/;

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

function json(status: number, payload: Record<string, unknown>) {
  return Response.json(payload, { status, headers: { "Cache-Control": "no-store", "X-Good-Meals-Contact-Version": "nextjs-1" } });
}
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
function host(value: string) { try { return new URL(value.includes("://") ? value : `https://${value}`).hostname.toLowerCase(); } catch { return ""; } }

async function readBody(request: Request): Promise<Record<string, unknown>> {
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) throw new HttpError(413, "El mensaje es demasiado largo.");
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "No se pudo leer el formulario.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) { await reader.cancel(); throw new HttpError(413, "El mensaje es demasiado largo."); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const raw = Buffer.concat(chunks).toString("utf8");
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType === "application/x-www-form-urlencoded") return Object.fromEntries(new URLSearchParams(raw));
  if (contentType !== "application/json") throw new HttpError(415, "Formato de formulario no admitido.");
  try {
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return body as Record<string, unknown>;
  } catch { throw new HttpError(400, "No se pudo leer el formulario."); }
}

export function validateSubmission(body: Record<string, unknown>) {
  const submission: Submission = {
    name: text(body.name).replace(/\s+/g, " "),
    email: text(body.email).toLowerCase(),
    phone: text(body.phone).replace(/\s+/g, " "),
    message: text(body.message).replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n"),
  };
  const errors: Record<string, string> = {};
  if (submission.name.length < 2 || submission.name.length > 100) errors.name = "Indica un nombre de entre 2 y 100 caracteres.";
  if (!emailPattern.test(submission.email) || submission.email.length > 254) errors.email = "Indica un email válido.";
  if (!/^[+()\d .-]{6,40}$/.test(submission.phone)) errors.phone = "Indica un teléfono válido.";
  if (submission.message.length < 10 || submission.message.length > 2000) errors.message = "El mensaje debe tener entre 10 y 2000 caracteres.";
  return { submission, errors };
}

export function buildEmails(submission: Submission, env: Environment, now: number): SendMailOptions[] {
  const lines = ["Nuevo mensaje desde Good Meals", "", `Nombre: ${submission.name}`, `Email: ${submission.email}`, `Teléfono: ${submission.phone}`, `Fecha: ${new Date(now).toISOString()}`, "", "Mensaje:", submission.message];
  return [{
    from: env.EMAIL_FROM, to: env.BUSINESS_EMAIL, replyTo: submission.email,
    subject: `Nuevo mensaje de ${submission.name} | Good Meals`,
    text: lines.join("\n"), html: `<h1>Nuevo mensaje desde Good Meals</h1><p>${lines.slice(2).map(escapeHtml).join("<br>")}</p>`,
    ...(env.MAIL_ENVELOPE_FROM ? { envelope: { from: env.MAIL_ENVELOPE_FROM, to: env.BUSINESS_EMAIL! } } : {}),
  }, {
    from: env.EMAIL_FROM, to: submission.email, replyTo: env.BUSINESS_EMAIL,
    subject: "Hemos recibido tu mensaje | Good Meals",
    text: `Hola ${submission.name},\n\nGracias por contactar con Good Meals. Hemos recibido tu mensaje y te responderemos pronto con la información que necesitas.\n\nUn saludo,\nEl equipo de Good Meals`,
    html: `<p>Hola ${escapeHtml(submission.name)},</p><p>Gracias por contactar con Good Meals. Hemos recibido tu mensaje y te responderemos pronto con la información que necesitas.</p><p>Un saludo,<br>El equipo de Good Meals</p>`,
    ...(env.MAIL_ENVELOPE_FROM ? { envelope: { from: env.MAIL_ENVELOPE_FROM, to: submission.email } } : {}),
  }];
}

// One bounded store per Node process. Multi-instance hosting needs a shared limiter.
export function createContactHandler({ env, fetch: fetcher, sendMail, now = Date.now }: Dependencies) {
  const attempts = new Map<string, { count: number; resetAt: number }>();
  const requireCaptchaConfig = () => {
    if (!env.TURNSTILE_SITE_KEY?.trim() || !env.TURNSTILE_SECRET_KEY?.trim()) throw new HttpError(503, unavailable);
  };
  return async function handle(request: Request): Promise<Response> {
    try {
      if (request.method === "GET") { requireCaptchaConfig(); return json(200, { sitekey: env.TURNSTILE_SITE_KEY }); }
      if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "GET, POST", "Cache-Control": "no-store" } });
      const origin = request.headers.get("origin");
      if (origin) {
        // Next.js may construct request.url with its internal localhost hostname.
        // Host identifies the origin the browser actually requested.
        const url = new URL(request.url);
        const requestOrigin = request.headers.get("host") ? `${url.protocol}//${request.headers.get("host")}` : url.origin;
        const allowed = [requestOrigin, env.SITE_URL, ...(env.ALLOWED_ORIGINS || "").split(",")]
          .flatMap(value => { try { return [new URL(value!.trim()).origin]; } catch { return []; } });
        if (!allowed.includes(origin)) throw new HttpError(403, "No se pudo enviar el mensaje desde este origen.");
      }
      const body = await readBody(request);
      if (body.action === "captcha-config") { requireCaptchaConfig(); return json(200, { sitekey: env.TURNSTILE_SITE_KEY }); }
      const { submission, errors } = validateSubmission(body);
      if (Object.keys(errors).length) return json(400, { ok: false, message: "Revisa los campos marcados e inténtalo de nuevo.", errors });
      const current = now();
      for (const [key, entry] of attempts) if (entry.resetAt <= current) attempts.delete(key);
      const ip = env.CONTACT_TRUST_PROXY === "true" ? request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown" : "unknown";
      const key = createHash("sha256").update(ip).digest("hex");
      const windowMs = Math.max(60000, Number(env.CONTACT_RATE_LIMIT_WINDOW_MS) || 900000);
      const max = Math.max(1, Number(env.CONTACT_RATE_LIMIT_MAX) || 5);
      const entry = attempts.get(key) || { count: 0, resetAt: current + windowMs };
      entry.count++;
      if (attempts.size >= 10000 && !attempts.has(key)) throw new HttpError(429, "Inténtalo de nuevo en unos minutos.");
      attempts.set(key, entry);
      if (entry.count > max) return new Response(JSON.stringify({ ok: false, message: "Has enviado varios mensajes en poco tiempo. Inténtalo de nuevo en unos minutos." }), { status: 429, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Retry-After": String(Math.ceil((entry.resetAt - current) / 1000)) } });
      requireCaptchaConfig();
      const token = body["cf-turnstile-response"];
      if (typeof token !== "string" || !token.trim() || token.length > 2048) throw new HttpError(400, invalidToken);
      let verification: { success: boolean; action?: string; hostname?: string };
      try {
        const response = await fetcher("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
          method: "POST", body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY!, response: token }),
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw new Error();
        verification = await response.json();
        if (!verification || typeof verification.success !== "boolean") throw new Error();
      } catch { throw new HttpError(503, "La verificación no está disponible ahora mismo. Inténtalo de nuevo en unos minutos."); }
      const expectedHost = host(request.headers.get("host") || new URL(request.url).host);
      if (!verification.success || verification.action !== "contact" || host(verification.hostname || "") !== expectedHost || !expectedHost) throw new HttpError(403, invalidToken);
      const fromAddress = env.EMAIL_FROM?.match(/<([^<>]+)>/)?.[1] || env.EMAIL_FROM || "";
      if (!emailPattern.test(env.BUSINESS_EMAIL || "") || !emailPattern.test(fromAddress) || /[\r\n]/.test(env.EMAIL_FROM || "") || (!!env.SMTP_USER !== !!env.SMTP_PASS) || (env.MAIL_ENVELOPE_FROM && !emailPattern.test(env.MAIL_ENVELOPE_FROM))) throw new HttpError(503, unavailable);
      const [business, confirmation] = buildEmails(submission, env, current);
      try { await sendMail(business); }
      catch (error) {
        if (error instanceof MailTransportUnavailableError) {
          console.error(error.message);
          throw new HttpError(503, unavailable);
        }
        console.error("Good Meals: business email delivery failed.");
        throw new HttpError(502, "No pudimos enviar el mensaje ahora mismo. Inténtalo de nuevo en unos minutos.");
      }
      // Once the business received the request, don't invite duplicate submissions if the receipt fails.
      try { await sendMail(confirmation); }
      catch { console.error("Good Meals: confirmation email delivery failed."); }
      return json(200, { ok: true, message: "Mensaje recibido. Te responderemos pronto." });
    } catch (error) {
      if (error instanceof HttpError) return json(error.status, { ok: false, message: error.message });
      console.error("Good Meals: contact request failed.");
      return json(500, { ok: false, message: unavailable });
    }
  };
}
