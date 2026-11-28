import test from "node:test";
import assert from "node:assert/strict";
import { delimiter, join } from "node:path";
import { createMailSender, createMailTransport, MailTransportUnavailableError } from "../lib/mail.ts";

test("existing configuration uses local Sendmail without mailbox credentials", () => {
  const transport = createMailTransport({ EMAIL_FROM: "Good Meals <info@example.com>", BUSINESS_EMAIL: "business@example.com" }, path => path === "/usr/sbin/sendmail");
  assert.equal(transport.transporter.name, "Sendmail");
  assert.deepEqual(transport.options, { sendmail: true, path: "/usr/sbin/sendmail", newline: "unix" });
  transport.close();
});

test("Sendmail discovery checks alternative hosting locations and PATH", () => {
  for (const path of ["/usr/lib/sendmail", "/usr/bin/sendmail", join("custom-mail", "sendmail")]) {
    const transport = createMailTransport({ PATH: ["other-bin", "custom-mail"].join(delimiter) }, candidate => candidate === path);
    assert.equal((transport.options as { path?: string }).path, path);
    transport.close();
  }
});

test("an explicit Sendmail path is respected and does not fall back when unavailable", () => {
  const path = join("hosting-tools", "sendmail");
  const transport = createMailTransport({ SENDMAIL_PATH: path }, candidate => candidate === path);
  assert.equal((transport.options as { path?: string }).path, path);
  transport.close();
  assert.throws(() => createMailTransport({ SENDMAIL_PATH: path }, candidate => candidate === "/usr/sbin/sendmail"), MailTransportUnavailableError);
});

test("missing local Sendmail fails closed", () => {
  assert.throws(() => createMailTransport({}, () => false), MailTransportUnavailableError);
});

test("SMTP is still selected when explicitly configured and never probes Sendmail", () => {
  const transport = createMailTransport({
    SMTP_HOST: "smtp.example.com", SMTP_USER: "mailbox@example.com", SMTP_PASS: "test-password",
  }, () => { throw new Error("Sendmail must not be checked for SMTP delivery"); });
  assert.equal(transport.transporter.name, "SMTP");
  assert.deepEqual(transport.options, {
    host: "smtp.example.com", port: 465, secure: true, requireTLS: true,
    auth: { user: "mailbox@example.com", pass: "test-password" },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 10000,
  });
  transport.close();
});

test("SMTP port 587 keeps STARTTLS enabled", () => {
  const transport = createMailTransport({ SMTP_HOST: "smtp.example.com", SMTP_PORT: "587", SMTP_SECURE: "false" });
  const options = transport.options as { port?: number; secure?: boolean; requireTLS?: boolean };
  assert.equal(options.port, 587);
  assert.equal(options.secure, false);
  assert.equal(options.requireTLS, true);
  transport.close();
});

test("missing local mail does not stop the application from starting", async () => {
  const sendMail = createMailSender({ SENDMAIL_PATH: join(import.meta.dirname, "sendmail-does-not-exist") });
  assert.equal(typeof sendMail, "function");
  await assert.rejects(sendMail({ from: "info@example.com", to: "business@example.com", text: "Test" }), MailTransportUnavailableError);
});
