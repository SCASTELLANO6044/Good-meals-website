"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { getTurnstileToken } from "@/lib/turnstile";
import { CONTACT_MESSAGE_MAX_LENGTH } from "@/lib/contact-message";
import { usePlateInquiry } from "@/components/plate-inquiry-provider";

export function ContactForm() {
  const { message, setMessage } = usePlateInquiry();
  const captcha = useRef<HTMLDivElement>(null);
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (message && sent) { setSent(false); setStatus(""); }
  }, [message, sent]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !captcha.current) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    submitting.current = true;
    setBusy(true);
    setSent(false);
    setStatus("Verificando de forma automática…");
    try {
      const payload = Object.fromEntries(new FormData(form).entries());
      const token = await getTurnstileToken(captcha.current);
      setStatus("Enviando mensaje…");
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, "cf-turnstile-response": token }),
        signal: AbortSignal.timeout(60000),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.errors ? Object.values(result.errors).join(" ") : result.message || "No pudimos enviar el mensaje. Inténtalo de nuevo.");
      form.reset();
      setMessage("");
      setSent(true);
      setStatus(result.message);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "No pudimos enviar el mensaje. Inténtalo de nuevo.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return <form className="contact-form" aria-label="Formulario de contacto" method="post" action="/api/contact" onSubmit={submit} data-reveal aria-busy={busy}>
    <div className="field-row">
      <label htmlFor="contact-name">Nombre <span>obligatorio</span></label>
      <input id="contact-name" name="name" type="text" autoComplete="name" minLength={2} maxLength={100} required placeholder="Tu nombre" />
    </div>
    <div className="field-grid">
      <div className="field-row">
        <label htmlFor="contact-email">Email <span>obligatorio</span></label>
        <input id="contact-email" name="email" type="email" autoComplete="email" maxLength={254} required placeholder="tu@email.com" />
      </div>
      <div className="field-row">
        <label htmlFor="contact-phone">Teléfono <span>obligatorio</span></label>
        <input id="contact-phone" name="phone" type="tel" autoComplete="tel" minLength={6} maxLength={40} pattern={String.raw`[+\(\)0-9 .\-]{6,40}`} required placeholder="+34 600 000 000" />
      </div>
    </div>
    <div className="field-row">
      <label htmlFor="contact-message">Mensaje <span>obligatorio</span></label>
      <textarea id="contact-message" name="message" rows={6} minLength={10} maxLength={CONTACT_MESSAGE_MAX_LENGTH} required placeholder="Cuéntanos sobre tu plan ideal, dudas o necesidades dietéticas." value={message} onChange={event => setMessage(event.target.value)} />
    </div>
    <div ref={captcha} />
    <button className="button button--primary" type="submit" disabled={busy}>{busy ? "Enviando…" : sent ? "Mensaje enviado" : "Enviar mensaje"}</button>
    <p className="captcha-notice">Protegido con verificación automática de Cloudflare Turnstile. Consulta su <a href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noopener noreferrer">aviso de privacidad</a>.</p>
    <noscript>Activa JavaScript para verificar y enviar el formulario, o escríbenos a info@goodmeals.es.</noscript>
    <p className="form-status" role="status" aria-live="polite">{status}</p>
  </form>;
}
