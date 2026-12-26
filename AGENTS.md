# Agent notes

## Running the app (Base44 sandbox)

- `docker compose -f docker-compose.base44.yml up -d` runs the Next.js dev server from the
  bind-mounted source on host port 3000. Dependencies live in the `node_modules` volume and are
  installed on every container start (there is no lockfile in the repo).
- Public Deriv client config for the sandbox lives in `.env.base44-defaults`, listed before
  `/run/base44/app.env` in the compose `env_file` list so real secrets always win.
  `next dev` does **not** load `.env.production`, so dev relies on the compose environment.
- `next.config.js` appends the preview origin to `allowedDevOrigins` only when
  `BASE44_PREVIEW_MODE === '1'` (Next blocks dev assets/HMR from the proxied host otherwise).

## Things that are not obvious

- Market data comes from Deriv's public WebSocket, so charts need a few seconds of ticks before
  they draw. `useTicks` fetches up to 1000 ticks of history on every symbol change; the charts lab
  slices that window client-side.
- `/dashboard` is the charts lab (public, no login needed). `/reports` is the positions table and
  redirects anonymous visitors to `/`.
- Type-check inside the container:
  `docker compose -f docker-compose.base44.yml exec -T web npx tsc --noEmit`
