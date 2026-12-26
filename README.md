# Manual of the Self

Your birth chart read as a manual of the self, plus a dated forecast of the "sky weather" moving through it.

- **Free:** how-to-read guide, big three, interactive chart wheel, the manual (every planet), inner aspects, today's sky weather, your Maya day, and your Destiny Matrix chart with three core readings. Calculated in the visitor's browser.
- **Paid ($9 for 9 months or $18 for 2 years, per chart, one payment, no renewals):** weather calendar and chapters ahead from the day of purchase, viewed 3, 6 or 9 months at a time, plus the full Destiny Matrix reading (talents, karmic tail, money, love, family lines, life purposes by age). The Destiny Matrix reading stays unlocked after the forecast ends. Calculated on the server and only returned with an unlock token. Purchases made before the 9-month plan keep a forecast that rolls forward, as they were promised (`shared/unlock.js`).
- **Season Letter (paid, optional):** a dated timeline of the reader's three biggest themes plus a short letter written by AI. On only when `OPENROUTER_API_KEY` is set.
- The sample chart's full forecast and Destiny Matrix reading are open as a demo.

## How payments work
Stripe Checkout (cards, wallets) plus an optional PayPal button, no database. Each Checkout Session stores a `chart_hash` (an HMAC of the birth chart, never the birth data). After payment `/api/claim` verifies the session with Stripe and returns an unlock token kept in the buyer's browser. `/api/restore` finds earlier purchases by checkout email + birth details for a new device.

## Render settings
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Environment:
  - `STRIPE_SECRET_KEY` — `sk_test_...` while testing, `sk_live_...` for real sales. Without it the site runs with purchases off.
  - `UNLOCK_SECRET` — optional random string that signs unlock tokens and purchase records. If set, never change it. If it isn't set, one is derived from `STRIPE_SECRET_KEY`, so **don't change the Stripe key either**: every buyer would be locked out, and Restore wouldn't find their purchase.
  - `PRICE_CENTS` — optional, default `900`.
  - `TWO_YEAR_PRICE_CENTS` — optional, default `1800`; `0` stops offering 2 years. Sales don't change this price, and the choice hides itself while a sale makes 9 months cheaper per month.
  - `SALE_PRICE_CENTS`, `SALE_STARTS`, `SALE_ENDS`, `SALE_NAME` — optional, one sale set by hand.
  - `SCHEDULED_SALES` — optional, `off` turns off the dated sales listed in `shared/sales.js`. Those start and end by themselves.
  - `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` — optional, from a PayPal REST app (developer.paypal.com → Apps & Credentials). With both set, a PayPal button shows next to card checkout.
  - `PAYPAL_ENV` — `sandbox` (default) while testing, `live` for real payments. Use the matching app's ID and secret.
  - `OPENROUTER_API_KEY`: optional; turns on the Season Letter. Use a key with a credit limit. Remove it to turn the letter off.
  - `SEASON_LETTER_MODEL`, `SEASON_LETTERS_PER_DAY`: optional, default `z-ai/glm-5.3-flash` and `300`.

## Season Letter
- `shared/season-letter.js` (server only) picks the three biggest slow-planet themes for the next 6 months and calculates their dates. The AI never sees or writes a date, and never receives a name, email, birth details or planet positions.
- Each letter is checked before it's shown: no astrology terms, dates, orders, certainty or missing parts, and exactly 6 options. One rewrite is allowed; after that the page shows the timeline without a letter.
- There is no database. Letters are kept in server memory until the next deploy and in the buyer's browser. A letter is rewritten when its themes change or a new month starts.

## PayPal
PayPal buyers pay in PayPal's own window. The server creates the order (price set on the server), captures it, checks it was for this chart, then records it in Stripe as a customer (email + `chart_hash`, `source: paypal`), so Restore works for PayPal buyers too. PayPal money lands in the PayPal account, not in Stripe payouts. Stripe promo codes only apply to card checkout.

## Project layout
- `shared/engine.js` chart maths (browser + server) · `shared/forecast.js` transit calendar (server only) · `shared/interp.js` interpretations · `shared/maya.js` Maya day count and its copy (`npm test` checks it against known dates) · `shared/matrix.js` Destiny Matrix numbers and free readings · `shared/season-letter.js` Season Letter (server only) · `shared/matrix-depth.js` full Destiny Matrix reading (server only) · `shared/cities.js` places
- `src/template.html`, `src/app.js` the page · `build.js` assembles `public/index.html`
- `server.js` Express server and API
