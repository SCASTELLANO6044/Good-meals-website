# Good Meals Website

The Good Meals site runs on **Next.js 16.4.6 (Active LTS)**, **React 19.3.1**, TypeScript, and **Node.js 24.x LTS**, matching Hostinger's managed Node.js hosting. It preserves the landing page, six meal pages, responsive styles, menu carousel and image viewer, and contact form. PHP is no longer required.

Next.js and React versions were checked on November 21, 2026 against the npm registry and the [Next.js support policy](https://nextjs.org/support-policy). Node.js 24.x is selected for [Hostinger compatibility](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/), checked on November 28, 2026. `.nvmrc` selects the Node.js 24 release line; `package-lock.json` records dependencies.

## Run locally

Install the latest available Node.js 24.x security patch, then:

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Pages and the menu viewer work without email credentials. Configure the contact form below before testing delivery.

For production:

```sh
npm run build
npm start
```

`npm start` needs a completed build. To use another port, run `npm start -- --port 4173`.

## Structure

- `app/page.tsx`: landing page with the original content and layout.
- `app/layout.tsx`: document language, metadata, and shared styling.
- `app/meals/[slug]/page.tsx`: statically generated meals with individual metadata; unknown meals return 404.
- `app/api/contact/route.ts`: Node.js contact endpoint.
- `components/`: header, meal cards, form, image viewer, and effects with cleanup on navigation.
- `components/hero-tray.tsx` and `hero-tray.css`: the hero food tray with opposing pointer parallax (3.5% travel, exponential smoothing) and a 700 ms zoom, without a cursor-following label. Hero brand lettering and the headline share the site's bold heading font; supporting copy uses the body font. Supports keyboard and touch toggling, a static reduced-motion composition, image/font readiness, and suspension outside the viewport, while the page is hidden, or while a modal is open. The mobile treatment centers the photograph at its natural aspect ratio over a blurred copy of the same asset.
- `public/assets/hero/food-tray-pedestal.webp`: generated editorial artwork, using the supplied blue-stone product scene for art direction and the original `pollo-caprese.JPG` for food/packaging reference. A single black tray of chicken, rice, tomato and zucchini sits on a pale blue stone pedestal under diagonal sunlight. Brand lettering stays in HTML. The original meal and hero photographs are retained.
- The landing hero fills the full page width. The compact headline, description, price, and plans link sit over the clear blue area of the photograph, alongside the fixed brand lettering. Text stays still while the photograph responds to the pointer. The original oversized slogan, proof badges, floating price card, and decorative background word are removed.
- `public/assets/hero/food-tray-pedestal-wide.webp` expands the same generated tray scene to a landscape composition with space for the text overlay. Smaller screens use the square original for the foreground and the wide scene for the blue backdrop, keeping the entire tray visible below the copy.
- `components/meal-builder.tsx` and `meal-builder.css`: ingredient assembly at `/#kitchen`, with six recipe presets and a custom plate mode. Mouse/touch dragging places ingredients on the plate; click/keyboard controls, portion adjustments, reset, replay, and reduced-motion support are included. Calories, protein, carbohydrates, fat, and declared ingredient allergens follow the current portions. Custom combinations are exploratory and link to contact for availability, not an ordering flow.
- `lib/meal-builder.ts`: the twelve ingredient portions, assumed blend compositions, preset layouts, and nutrition calculations. All builder values are estimates based on displayed cooked portions; they do not replace the original verified recipe totals in `lib/meals.ts`. `lib/nutrition-reference.json` contains the 18 relevant per-100-g records from the public USDA FoodData Central SR Legacy April 2018 CSV dataset, including source IDs. Oil is included in applicable assumed blends; cod is used as a white-fish proxy for hake. Replace assumptions with kitchen-approved portion specifications before treating builder values as product nutrition labels.
- The builder's **Añadir plato al mensaje** button appends the selected ingredients, total grams, and portion counts to the editable contact message. A brief green confirmation with an animated checkmark keeps visitors at the builder; focus and scroll position remain in place. Existing text and additional distinct plates are preserved; duplicate clicks do not duplicate a summary. Empty plates are disabled, and a full message prompts the visitor to shorten it without truncating any text. Nothing is sent until the contact form is submitted.
- `lib/meals.ts`: single source for meal content, nutrition, allergens, and images. Add a meal here to generate its page and card.
- `lib/contact.ts`: validation, rate limits, Turnstile verification, and email composition.
- `lib/mail.ts`: local Sendmail delivery, with optional SMTP support.
- `lib/turnstile.ts`: on-demand browser verification with a fresh token per submission.
- `public/assets/`: original photos, menu images, and logos served at `/assets/...`.
- `public/assets/ingredients/meal-ingredients.webp`: generated illustrative ingredient cutouts in a transparent 4-column, 3-row atlas. These are animation artwork, not photographs of the delivered meals; the existing meal photos remain in the recipe picker and meal pages.
- `app/globals.css`: original responsive styles; content remains visible without JavaScript.

Obsolete HTML files, browser globals, the PHP handler/router, and Apache configuration have been replaced. `/index.html` and `/meals/<slug>.html` permanently redirect to the new URLs. `/api/contact.php` is a compatibility rewrite to the Node endpoint, preserving POST bodies.

The old newsletter widget had no subscription backend. Its footer action now links to the contact form instead of displaying a subscription confirmation without saving a subscription.

## Contact form

Copy `.env.example` to `.env.local` and fill in your settings. Next.js also loads an existing root `.env`, so existing business addresses and Turnstile keys can be retained. Hosting environment variables take precedence. Keep credentials out of version control; secrets never use a `NEXT_PUBLIC_` prefix.

### Email

By default, Nodemailer sends through the hosting server's local **Sendmail** service, the same mechanism used by PHP's `mail()`. Retain the existing `BUSINESS_EMAIL`, `EMAIL_FROM`, and optional `MAIL_ENVELOPE_FROM`; no mailbox username or password is needed for this mode. The app checks standard Sendmail locations and the process `PATH`. An optional `SENDMAIL_PATH` can select another executable location.

The Node.js hosting environment must expose an executable Sendmail service. A working PHP mail service on the previous hosting environment does not prove that it is accessible inside the new Node.js environment. If unavailable, the request returns an error and the runtime log states that Sendmail is inaccessible; it never claims delivery succeeded. Ask the host to confirm local-mail availability, retain a PHP-hosted mail endpoint, or use SMTP if the Node.js environment does not provide local mail.

**Optional SMTP delivery:** setting `SMTP_HOST` selects SMTP instead of Sendmail:

```dotenv
BUSINESS_EMAIL=info@goodmeals.es
EMAIL_FROM="Good Meals <info@goodmeals.es>"
MAIL_ENVELOPE_FROM=info@goodmeals.es
SMTP_HOST=smtp.example.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password
```

For SMTP, use the host and credentials supplied by your email service. Port 465 uses implicit TLS; for port 587 set `SMTP_SECURE=false` to use STARTTLS. TLS is required. Supply `SMTP_USER` and `SMTP_PASS` together; leave both empty only for a trusted relay supporting unauthenticated delivery. SMTP failures do not retry through Sendmail, avoiding duplicate messages or hiding a broken SMTP configuration. `MAIL_ENVELOPE_FROM` is optional in either delivery mode.

The server sends the business message first, with the visitor's email as Reply-To, then sends a receipt. Business delivery failure returns an error. A receipt failure is logged without inviting a duplicate after the business message was accepted. HTML is escaped, errors do not expose credentials, and logs omit form contents.

### Cloudflare Turnstile

Create an **Invisible** widget in the [Cloudflare dashboard](https://dash.cloudflare.com/?to=/:account/turnstile). Allow each hostname serving the form, including development and preview hostnames when needed:

```dotenv
TURNSTILE_SITE_KEY=your-public-site-key
TURNSTILE_SECRET_KEY=your-private-secret-key
SITE_URL=https://goodmeals.es
ALLOWED_ORIGINS=https://goodmeals.es,https://www.goodmeals.es
```

`GET /api/contact` and a JSON POST with `{"action":"captcha-config"}` return only the public key with `Cache-Control: no-store`, without consuming submission limits. Submissions require `name`, `email`, `phone`, `message`, and `cf-turnstile-response`. JSON and URL encoded bodies are supported with a 16 KiB limit and server-side field validation.

The server checks Turnstile's success flag, the `contact` action, and the request hostname before sending email. Missing keys/tokens, invalid verification, and service failures block delivery. Use a real development widget for end-to-end checks: dummy tokens do not satisfy production hostname/action checks. Automated tests mock verification and email and never send real messages.

The form retains Cloudflare's privacy disclosure. Also retain the required disclosure in the site's privacy policy for invisible widgets.

### Origins and rate limits

Same-origin POSTs are accepted. `SITE_URL` and comma-separated `ALLOWED_ORIGINS` allow additional exact origins (scheme, hostname, and port). Requests without Origin still require validation and CAPTCHA.

```dotenv
CONTACT_RATE_LIMIT_MAX=5
CONTACT_RATE_LIMIT_WINDOW_MS=900000
CONTACT_TRUST_PROXY=false
```

A bounded in-memory store limits attempts per Node process. Requests share a conservative bucket by default, because Next.js route handlers cannot obtain a trustworthy socket address. Behind a trusted reverse proxy that **overwrites** `X-Forwarded-For`, set `CONTACT_TRUST_PROXY=true` for per-client limits. Do not enable this on a directly exposed server accepting arbitrary forwarding headers. Multiple instances or serverless deployments need a shared rate limiter; process-local limits reset on restart.

## Verification

```sh
npm run typecheck
npm test
npm run build
```

Tests cover configuration, Sendmail discovery, optional SMTP selection, invalid fields, body limits, origins, CAPTCHA failures, hostname/action checks, escaped email content, delivery failures, limit expiry, and proxy trust. No external email or verification calls are made by tests.

## Deployment

Use hosting that supports Next.js App Router and Node.js 24.x LTS. Set the environment variables above, install with `npm ci`, build with `npm run build`, and start with `npm start` (managed Next.js platforms handle the start step). Configure your domain and reverse proxy to serve the app. `PORT` controls the production port.

For Hostinger ZIP deployment, select the server-side **Next.js** framework preset and **Node.js 24.x**. Use `npm run build` as the build command and `npm start` as the start command when prompted. Upload the source archive with `package.json` at its root; Hostinger installs dependencies and creates the production build. Import the private `.env` through Hostinger's Environment Variables settings separately. Do not include `.env`, `node_modules`, `.next`, or Git history in the source ZIP.

Contact submissions require a Node.js server. Uploading to the old PHP-only document root or using a static export will not run the API. Allow outbound HTTPS to `challenges.cloudflare.com`, plus access to the local Sendmail executable or outbound SMTP for the selected delivery mode. Keep `.env` files private and serve only Next.js routes and `public/` assets.
