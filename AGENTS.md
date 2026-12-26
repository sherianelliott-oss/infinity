# AGENTS.md

## Running locally (Base44 sandbox)

- `docker compose -f docker-compose.base44.yml up -d` runs `next dev` (Turbopack) from the
  bind-mounted repo on port 3000. Dependencies are installed into the bind mount on
  container start (`npm install`), which also maintains `package-lock.json`.
- `next dev` does not load `.env.production`. Public Deriv config (app id, name, OAuth
  scopes, font) lives in `.env.base44-defaults`, listed first in compose `env_file:`;
  platform secrets come from `/run/base44/app.env` after it. There are no app secrets
  required to boot.
- `@deriv/core` is resolved through the `tsconfig.json` path alias to `packages/core/src`
  (it is not an npm dependency), and `next.config.js` transpiles it.
- `next.config.js` adds `allowedDevOrigins` for the preview origin only when
  `BASE44_PREVIEW_MODE === '1'` (uses `BASE44_PUBLIC_HOST_SUFFIX` and
  `BASE44_SANDBOX_HOST_DOMAIN`). With the flag unset the config is unchanged.

## Checks

- Type check: `docker compose -f docker-compose.base44.yml exec -T web npx tsc --noEmit`
- The home dashboard (`/`) works signed out (public Deriv WS streams ticks).
- `/reports` is login-gated: an anonymous visitor is redirected back to `/` after the auth
  state settles. Signed-in UI (header balance / session P/L pill, positions table) needs a
  real Deriv login to view.

## Look / theming notes

- The UI uses the Infinity AI dark palette by default (`ThemeProvider defaultTheme="dark"`
  in `components/custom/providers.tsx`); the header theme toggle still switches to light.
- Theme tokens live in `app/globals.css`; `--border` and `--input` must stay solid RGB
  triplets (no embedded alpha) because Tailwind appends alpha via `/opacity` modifiers
  (`rgb(var(--border) / .7)`), and an embedded alpha makes the declaration invalid.
- `app/custom.css` holds the `infinity-card` surface, ambient background glow,
  `.infinity-ring-track` stroke for digit rings, and the `.infinity-pulse` live dot.
  `.infinity-ring-track` is a plain class rather than a Tailwind `stroke-*` utility
  because Turbopack's Tailwind scan did not pick up newly added `stroke-*` utilities.
- `components/recent-ticks.tsx` shows recent last digits with M/D, O/U or E/O outcome
  badges for the current contract mode; `prices` is exposed from `useDigitsTrading` for it.
