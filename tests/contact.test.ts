import test from "node:test";
import assert from "node:assert/strict";
import { createContactHandler } from "../lib/contact.ts";
import { MailTransportUnavailableError } from "../lib/mail.ts";
import type { SendMailOptions } from "nodemailer";

const config = {
  SITE_URL: "https://goodmeals.example", BUSINESS_EMAIL: "business@example.com",
  EMAIL_FROM: "Good Meals <info@example.com>", SMTP_HOST: "smtp.example.com",
  TURNSTILE_SITE_KEY: "public-test-key", TURNSTILE_SECRET_KEY: "private-test-key",
};
const valid = { name: "Ana Test", email: "ana@example.com", phone: "+34 600 000 000", message: "Quiero información del plan semanal.", "cf-turnstile-response": "fresh-token" };
function request(body: unknown = valid, headers: Record<string, string> = {}) {
  return new Request("https://goodmeals.example/api/contact", {
    method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body),
  });
}
function setup(options: { env?: Record<string, string | undefined>; verification?: unknown; fetchError?: boolean; failMail?: number; mailError?: Error } = {}) {
  const sent: SendMailOptions[] = [];
  let verifications = 0;
  let time = 100000;
  const handler = createContactHandler({
    env: { ...config, ...options.env }, now: () => time,
    fetch: (async () => {
      verifications++;
      if (options.fetchError) throw new Error("offline");
      return Response.json(options.verification ?? { success: true, hostname: "goodmeals.example", action: "contact" });
    }) as typeof fetch,
    sendMail: async mail => { if (options.mailError) throw options.mailError; sent.push(mail); if (sent.length === options.failMail) throw new Error("Mail delivery failed"); },
  });
  return { handler, sent, verifications: () => verifications, advance: (ms: number) => { time += ms; } };
}

test("configuration returns only the public key with no-store and sends no email", async () => {
  const s = setup();
  for (const req of [new Request("https://goodmeals.example/api/contact"), request({ action: "captcha-config" })]) {
    const response = await s.handler(req);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { sitekey: config.TURNSTILE_SITE_KEY });
  }
  assert.equal(s.verifications(), 0);
  assert.equal(s.sent.length, 0);
});
test("configuration requests do not consume the submission rate limit", async () => {
  const s = setup({ env: { CONTACT_RATE_LIMIT_MAX: "1" } });
  for (let i = 0; i < 7; i++) assert.equal((await s.handler(request({ action: "captcha-config" }))).status, 200);
  assert.equal((await s.handler(request())).status, 200);
});
test("invalid fields and wrong value types fail without verifying or sending", async () => {
  const s = setup();
  const response = await s.handler(request({ name: [], email: "bad", phone: "bad", message: "short" }));
  assert.equal(response.status, 400);
  assert.deepEqual(Object.keys((await response.json()).errors).sort(), ["email", "message", "name", "phone"]);
  assert.equal(s.verifications(), 0);
  assert.equal(s.sent.length, 0);
});
test("cross-origin posts are blocked, configured origins are allowed", async () => {
  const s = setup({ env: { ALLOWED_ORIGINS: "https://preview.example/" } });
  assert.equal((await s.handler(request(valid, { Origin: "https://attacker.example" }))).status, 403);
  assert.equal((await s.handler(request(valid, { Origin: "https://preview.example" }))).status, 200);
});
test("malformed JSON, arrays and unsupported bodies are rejected", async () => {
  const s = setup();
  for (const body of ["{", "[]", "null"]) assert.equal((await s.handler(new Request("https://goodmeals.example/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body }))).status, 400);
  assert.equal((await s.handler(new Request("https://goodmeals.example/api/contact", { method: "POST", body: "plain text" }))).status, 415);
});
test("same-origin checks use the public Host when Next.js supplies an internal URL", async () => {
  const s = setup();
  const response = await s.handler(new Request("http://localhost:4173/api/contact", {
    method: "POST", headers: { Host: "127.0.0.1:4173", Origin: "http://127.0.0.1:4173", "Content-Type": "application/json" },
    body: JSON.stringify({ action: "captcha-config" }),
  }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { sitekey: config.TURNSTILE_SITE_KEY });
});
test("body size is bounded even without Content-Length", async () => {
  const s = setup();
  const req = new Request("https://goodmeals.example/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: "x".repeat(16385) });
  assert.equal((await s.handler(req)).status, 413);
  assert.equal(s.sent.length, 0);
});
test("URL encoded form submissions remain supported", async () => {
  const s = setup();
  const response = await s.handler(new Request("https://goodmeals.example/api/contact", { method: "POST", body: new URLSearchParams(valid) }));
  assert.equal(response.status, 200);
  assert.equal(s.sent.length, 2);
});
test("missing configuration fails closed", async () => {
  for (const env of [{ TURNSTILE_SECRET_KEY: "" }, { BUSINESS_EMAIL: "" }, { EMAIL_FROM: "invalid" }, { SMTP_USER: "user", SMTP_PASS: "" }]) {
    const s = setup({ env });
    assert.equal((await s.handler(request())).status, 503);
    assert.equal(s.sent.length, 0);
  }
});

test("the existing email settings work without SMTP when local mail is available", async () => {
  const s = setup({ env: { SMTP_HOST: undefined } });
  const response = await s.handler(request());
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ok, true);
  assert.equal(s.verifications(), 1);
  assert.equal(s.sent.length, 2);
});

test("unavailable local mail returns an error instead of claiming success", async () => {
  const s = setup({ env: { SMTP_HOST: undefined }, mailError: new MailTransportUnavailableError() });
  const response = await s.handler(request());
  assert.equal(response.status, 503);
  const result = await response.json();
  assert.equal(result.ok, false);
  assert.doesNotMatch(result.message, /sendmail|executable/i);
  assert.equal(s.sent.length, 0);
});
test("missing or oversized CAPTCHA tokens cannot send email", async () => {
  const s = setup();
  for (const token of ["", "x".repeat(2049), 123]) assert.equal((await s.handler(request({ ...valid, "cf-turnstile-response": token }))).status, 400);
  assert.equal(s.verifications(), 0);
  assert.equal(s.sent.length, 0);
});
test("failed, wrong-action and wrong-host CAPTCHA responses are rejected", async () => {
  for (const verification of [{ success: false }, { success: true, hostname: "goodmeals.example", action: "newsletter" }, { success: true, hostname: "attacker.example", action: "contact" }]) {
    const s = setup({ verification });
    assert.equal((await s.handler(request())).status, 403);
    assert.equal(s.sent.length, 0);
  }
});
test("verification service failures and malformed responses fail closed", async () => {
  for (const options of [{ fetchError: true }, { verification: { success: "true" } }]) {
    const s = setup(options);
    assert.equal((await s.handler(request())).status, 503);
    assert.equal(s.sent.length, 0);
  }
});
test("valid submission sends the business message and confirmation, escaping HTML", async () => {
  const s = setup();
  const response = await s.handler(request({ ...valid, name: "Ana <script>", message: "<img src=x onerror=alert(1)>" }));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ok, true);
  assert.equal(s.sent.length, 2);
  assert.equal(s.sent[0].to, config.BUSINESS_EMAIL);
  assert.equal(s.sent[0].replyTo, valid.email);
  assert.equal(s.sent[1].to, valid.email);
  assert.match(s.sent[0].html as string, /&lt;script&gt;/);
  assert.doesNotMatch(s.sent[0].html as string, /<img/);
});
test("business email failure reports 502; receipt failure does not invite duplicates", async () => {
  const businessFailure = setup({ failMail: 1 });
  assert.equal((await businessFailure.handler(request())).status, 502);
  assert.equal(businessFailure.sent.length, 1);
  const receiptFailure = setup({ failMail: 2 });
  assert.equal((await receiptFailure.handler(request())).status, 200);
});
test("rate limit returns retry time and expires", async () => {
  const s = setup({ env: { CONTACT_RATE_LIMIT_MAX: "1", CONTACT_RATE_LIMIT_WINDOW_MS: "60000" } });
  assert.equal((await s.handler(request())).status, 200);
  const limited = await s.handler(request());
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "60");
  s.advance(60001);
  assert.equal((await s.handler(request())).status, 200);
});
test("forwarded addresses are trusted only with explicit proxy configuration", async () => {
  const s = setup({ env: { CONTACT_RATE_LIMIT_MAX: "1" } });
  assert.equal((await s.handler(request(valid, { "x-forwarded-for": "192.0.2.1" }))).status, 200);
  assert.equal((await s.handler(request(valid, { "x-forwarded-for": "192.0.2.2" }))).status, 429);
  const proxy = setup({ env: { CONTACT_RATE_LIMIT_MAX: "1", CONTACT_TRUST_PROXY: "true" } });
  assert.equal((await proxy.handler(request(valid, { "x-forwarded-for": "192.0.2.1" }))).status, 200);
  assert.equal((await proxy.handler(request(valid, { "x-forwarded-for": "192.0.2.2" }))).status, 200);
});
