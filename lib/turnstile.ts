type TurnstileApi = {
  render(container: HTMLElement, options: Record<string, unknown>): string;
  execute(widget: string): void;
  remove(widget: string): void;
};

declare global { interface Window { turnstile?: TurnstileApi } }

let apiPromise: Promise<TurnstileApi> | undefined;
const verificationError = "No se pudo completar la verificación. Inténtalo de nuevo o contacta con info@goodmeals.es.";

function loadApi(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => { window.clearTimeout(timer); script.remove(); reject(new Error(verificationError)); };
    const timer = window.setTimeout(fail, 15000);
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onerror = fail;
    script.onload = () => {
      if (!window.turnstile) return fail();
      window.clearTimeout(timer);
      resolve(window.turnstile);
    };
    document.head.appendChild(script);
  }).catch(error => { apiPromise = undefined; throw error; });
  return apiPromise;
}

export async function getTurnstileToken(container: HTMLElement): Promise<string> {
  const response = await fetch("/api/contact", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ action: "captcha-config" }),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  const config = await response.json();
  if (!response.ok || !config.sitekey) throw new Error(config.message || verificationError);
  const api = await loadApi();
  let widget: string | undefined;
  let timer: number | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = () => reject(new Error(verificationError));
      timer = window.setTimeout(fail, 25000);
      widget = api.render(container, {
        sitekey: config.sitekey, action: "contact", language: "es", execution: "execute",
        "response-field": false, retry: "never", callback: resolve,
        "error-callback": () => { fail(); return true; },
        "expired-callback": fail, "timeout-callback": fail,
      });
      api.execute(widget);
    });
  } finally {
    window.clearTimeout(timer);
    if (widget !== undefined) api.remove(widget);
  }
}
