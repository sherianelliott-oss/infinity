# Working in this repo

Next.js 16 (App Router, Turbopack) trading front end on the Deriv WebSocket API.
No backend, no database: the browser talks to Deriv directly.

## Run it

`docker-compose.base44.yml` is the sandbox/dev runbook:

- One `web` service on Node 22 runs `npm run dev` on host port 3000 from the
  bind-mounted source, with `node_modules` in a named volume.
- `env_file` lists `./.env.production` (it only holds `NEXT_PUBLIC_*` values,
  which `next dev` does not load on its own) first and `/run/base44/app.env`
  last so platform secrets win.
- Do **not** set `NODE_ENV` on the service: with `NODE_ENV=development` in the
  environment, `next build` fails prerendering `/_global-error` with
  `Cannot read properties of null (reading 'useContext')`.
- `next.config.js` adds `allowedDevOrigins` only when `BASE44_PREVIEW_MODE=1`,
  so the preview proxy origin can load dev assets and HMR.

## Checks

Run inside the container (the sandbox host has no Node):

```bash
docker compose -f docker-compose.base44.yml exec -T web npm run build
```

`npm run build` is what CI (`.github/workflows/ci.yml`) runs, after `npm ci`.

## Notes

- `package-lock.json` is committed; keep it in sync when dependencies change.
- `@deriv/core` is resolved through `tsconfig.json` paths to `packages/core/src`
  (also listed in `transpilePackages`), not from `node_modules`.
- `/reports` requires a signed-in Deriv account; signed out it redirects to `/`.
  Login needs a real Deriv session, so signed-in screens cannot be verified
  anonymously.
