# Deployment & Production Configuration (Section 18)

## Build & run

```
docker compose build
docker compose up -d
```

`Dockerfile` is a 3-stage build (deps → builder → runner) producing a
Next.js `output: "standalone"` image — the runner stage only carries
`.next/standalone`, `.next/static`, and `public`, not `node_modules` or
source. Runs as a non-root `nextjs` user. `docker-compose.yml` wires up
MySQL 8 and Redis 7 alongside the app for a self-contained local/staging
stack; production deployments would point `DATABASE_URL`/`REDIS_URL` at
managed services instead and drop the `db`/`redis` services.

A `HEALTHCHECK` calls `/api/health` (Section 3) directly — an
orchestrator restarting only on "process exited" would miss a container
that's still running but has lost its database connection; this catches
that.

## Environment validation

`src/lib/env.ts`'s `validateEnv()` runs once at server start (from
`src/instrumentation.ts`, Node runtime only — not at Docker build time,
since the builder stage has no runtime secrets, and not at module-import
time, since that would run during `next build` too). Two tiers:

- **Always required** (`DATABASE_URL`, `NEXTAUTH_SECRET`): the app cannot
  start without these in any environment.
- **Required in production only**: Stripe keys, Cloudinary credentials,
  `CRON_SECRET`. Development can run with these unset — `stripe.ts`,
  `cloudinary.ts`, and the webhook route all degrade gracefully — but a
  real deployment silently running without payments or image uploads
  configured is a bug, not a feature, so these fail startup outside dev.

Missing vars produce one error listing everything missing, not a
one-at-a-time discovery loop.

## HTTPS enforcement

`Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
(`next.config.ts`) tells browsers to only ever use HTTPS for this origin
after their first HTTPS visit. Actual HTTP→HTTPS redirection is
deliberately left to the reverse proxy / load balancer in front of the
app (nginx, Caddy, an ALB, Cloudflare, ...), not implemented in-app —
that's where TLS is actually terminated in this `output: "standalone"`
self-hosted deployment model, and where `X-Forwarded-Proto` can be
trusted unambiguously. An app-level redirect based on a
possibly-untrusted forwarded header would either be redundant with the
proxy's own redirect or, if the proxy isn't configured to set that header
correctly, could redirect-loop.

## Security headers

Set globally in `next.config.ts`'s `headers()`: a real `Content-Security-Policy`
(scoped to this app's actual dependencies — Cloudinary images, OpenStreetMap
tiles, self-hosted fonts; `frame-ancestors 'none'` and `frame-src 'none'`
since nothing here is ever framed or frames anything), HSTS (above),
`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`,
`Referrer-Policy: strict-origin-when-cross-origin`, and a `Permissions-Policy`
that only grants `geolocation` (used by the partner property form's
map auto-fill) and denies camera/microphone/payment. `poweredByHeader: false`
also drops the `X-Powered-By: Next.js` header (Section 18 addition — no
functional effect, standard hardening step).

## Compression & caching

`compress: true` (gzip/Brotli) is Next's default, set explicitly here so
it isn't relying on an implicit default. Static assets (`_next/static/*`)
and ISR-rendered pages get Next's own long-lived Cache-Control headers
automatically — nothing to add there. Every route under `src/app/api/*`
(auth, invoices, cron jobs, the Stripe webhook, health check) is
inherently personalized or non-idempotent, so none of them should carry
public caching headers; this was verified rather than assumed — see the
full list in this file's history — and none had one to remove.

## Image optimization

Covered in full in Section 12's notes (`docs/Performance.md`) —
Cloudinary's own transformation URLs (`f_auto,q_auto`, responsive
`sizes`) via a custom `next/image` loader (`src/lib/cloudinary-image-loader.ts`),
so Next's own image optimizer is bypassed in favor of Cloudinary's CDN,
which already serves WebP/AVIF automatically per-`Accept` header.

## Logging

`src/lib/logger.ts` is the single structured-logging entry point
(`logger.info/warn/error`, JSON in production, forwarded to Sentry on
warn/error — see Section 1). No `console.log` calls were introduced by
this Phase 6 pass; existing `console.error` calls in `auth.ts`'s
`authorize()` predate it and are deliberately left as-is (see that file —
they're diagnostic-only paths that already return `null`/generic errors
to the client, not a logging gap).

## Production build

`npm run build` (used by the Dockerfile's builder stage) was run and
passes clean — no type errors, no build failures. Two Sentry SDK
deprecation warnings (`disableLogger`, `automaticVercelMonitors` config
keys) and one "add `onRouterTransitionStart`" notice surfaced during this
section and were fixed: the two config keys moved under
`withSentryConfig`'s `webpack` option, and `instrumentation-client.ts`
now exports `onRouterTransitionStart = Sentry.captureRouterTransitionStart`
so client-side route navigations get their own performance spans, not
just the initial page load.
