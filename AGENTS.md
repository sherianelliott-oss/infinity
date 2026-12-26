# Working notes

## Running the app in the sandbox

- `docker compose -f docker-compose.base44.yml up -d` starts the Next.js dev server from the
  bind-mounted source on host port 3000. It runs on `node:22`; dependencies are installed at
  container startup into the `node_modules` volume from `package-lock.json`, so a fresh boot takes
  a couple of minutes.
- `.next` is a named volume as well, so the dev build cache never lands in the checkout.
- Dev env vars come from `env_file: ./.env.production`: `next dev` only auto-loads
  `.env.production` for production builds, so the `NEXT_PUBLIC_DERIV_*` values have to be passed in
  explicitly. `/run/base44/app.env` is the last `env_file`, so platform secrets always win.
- `next.config.js` adds `3000-<suffix>` to `allowedDevOrigins` only when `BASE44_PREVIEW_MODE=1`.
  With the flag unset, `next dev` / `next build` behave exactly as before.

## Checking changes

- Type check: `docker compose -f docker-compose.base44.yml exec -T web npx tsc --noEmit`.
- Pages: `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/account` (also
  `/strategies`, `/journal`, `/lab`).
- The console pages work signed out: the public WebSocket streams ticks, so the analyzers, the
  digit ring and the strategy matrix show live numbers. Trade data (Journal, account balance)
  needs a real Deriv login — an anonymous preview browser sees the empty/login states.
- `GET /app-config.json` 404s locally. That is expected: the no-code config is injected at deploy
  time and the dashboard falls back to its standard layout.

## Console pages

- Shared chrome: `components/custom/app-shell.tsx` and `app-nav.tsx`; neon primitives in
  `components/custom/neon.tsx`. These pages keep their dark look regardless of the app theme.
- The standard dashboard (`/`, no `appConfig`, not edit mode) is `components/console-dashboard.tsx`
  — dark neon tick panel, digit ring, Gen AI scans and trade console, fed by the same
  `useDigitsTrading` state. The no-code `appConfig` and edit-mode paths keep the template layout in
  `components/digits-view.tsx`. AppNav's signed-out account card calls `auth.login()`.
- Strategy models live in `lib/strategies.ts` — four built-ins plus user models stored in
  `localStorage` under `infinity:lab-strategies`. "Apply" writes `infinity:active-strategy`, and
  `components/live-digits.tsx` reads it once on dashboard mount to load the contract and digit into
  the trade controls ("Clear applied" on the matrix removes it).
- Analyzer math is in `lib/market-analysis.ts`, computed from the 1000-tick buffer exposed as
  `useDigitsTrading().prices`.
- The nav only links to pages that exist here. The reference console also showed Chart, Auto
  Trader, Bulk Trader, Admin Panel and Logging; those pages are not part of this app.
