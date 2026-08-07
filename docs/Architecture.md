# Architecture

## Overview

VOVACATION is a single Next.js 16 (App Router) application — a monolith,
not a set of separate services. React 19 on the frontend, TypeScript
throughout, MySQL via Prisma 7 as the system of record, Redis as an
optional cache/rate-limit layer, Stripe for payments, Cloudinary for
image storage/delivery, NextAuth v5 for auth. Deployed as a single
Docker image (`output: "standalone"`, see `Dockerfile` /
`docs/Deployment.md`).

## Route groups

`src/app/` splits by audience, not by feature:

- `(marketing)/` — public site (home, search, hotel/destination/experience
  pages) plus the signed-in guest `dashboard/*` area, sharing one
  `Header`/`Footer` layout.
- `(auth)/` — login/register/password-reset, its own `AuthShell` layout
  (no header/footer).
- `admin/` — internal staff tools, gated in `proxy.ts` (role must be
  `ADMIN`/`SUPER_ADMIN`) and again in `admin/layout.tsx` server-side.
- `partner/dashboard/` — hotel-owner tools, gated the same way for
  `HOTEL_OWNER` (admins can also access, for support).
- `partner/(public)/` — partner marketing/onboarding pages, public.
- `api/` — route handlers: NextAuth, Stripe webhook, cron endpoints,
  health check, invoice PDF generation. Everything else is a Server
  Action, not a REST endpoint.

`admin/layout.tsx` and `partner/dashboard/layout.tsx` both render through
the same `DashboardShell` component (`src/components/layout/dashboard-shell.tsx`)
— one sidebar-shell implementation for both roles, differing only in the
nav passed in.

## Layers

- **`src/app/`** — routes, layouts, pages. Server Components fetch data
  directly from `src/services/*`; almost nothing here talks to Prisma
  directly.
- **`src/services/`** — read-side query logic (`property.service.ts`,
  `booking.service.ts`, `admin/*.service.ts`, ...). Each function is a
  focused Prisma query or small aggregation, reused by both pages and
  Server Actions. Admin/partner-scoped services live in their own
  subdirectories.
- **`src/actions/`** — Server Actions (`"use server"`), the only write
  path. Each validates input (zod, `src/features/*/schemas.ts`), checks
  `auth()`, performs the mutation (often via `services/` or a `$transaction`),
  and — for anything security- or business-relevant — calls
  `recordAuditLog` (`src/lib/audit-log.ts`).
- **`src/features/`** — client-side feature UI: forms, schemas, and the
  components that call the actions above. Organized by feature
  (`booking/`, `auth/`, `profile/`, `experiences/`, `partner/`, `admin/`),
  not by route.
- **`src/lib/`** — cross-cutting infrastructure: `prisma.ts`, `auth.ts`,
  `stripe.ts`, `cloudinary.ts`, `redis.ts`, `cache.ts`, `logger.ts`,
  `rate-limit.ts`, `audit-log.ts`, `env.ts`, and the Section 6 analytics
  clients.

## Cross-cutting infrastructure (Phase 6 additions)

- **`src/instrumentation.ts`** — the one place that runs once at server
  boot: registers OpenTelemetry (`registerOTel`), validates required env
  vars (`validateEnv`, fails fast rather than degrading silently), starts
  the in-process email queue worker, and loads the Sentry server/edge
  configs. Also exports `onRequestError` for Sentry's global
  Server-Component/Route-Handler/Server-Action error hook.
- **`src/proxy.ts`** (this Next version's renamed `middleware.ts`) — the
  only place that runs before every matched request. Handles
  role-based route gating for `/admin`, `/partner/dashboard`,
  `/dashboard`, `/checkout`, `/booking`, and stamps every response (and
  forwarded request) with an `x-request-id` for correlation
  (`src/lib/request-context.ts`). Deliberately scoped to those routes
  only — not the whole site — so public/marketing/search pages keep the
  near-static ISR performance profile they were built for.
- **`src/lib/cache.ts`** — the Redis-or-in-memory-fallback cache layer
  used by hot read paths (featured properties, deals, experiences,
  business metrics, search destinations). See `docs/Performance.md`.
- **`src/lib/audit-log.ts`** — the append-only security/business audit
  trail (`AdminLog` table). Every write path that matters (logins,
  bookings, refunds, admin actions, profile changes, consent) calls
  `recordAuditLog`, which also forwards to PostHog when there's a real
  actor. See `docs/Security.md`.

## Background work

- **Email queue** (`src/lib/email/queue.ts`) — an in-process worker
  started from `instrumentation.ts`, not a separate service/container.
- **Cron routes** (`src/app/api/cron/*`) — `booking-lifecycle` (status
  transitions, loyalty/referral rewards), `fraud-scan`, `cache-warm`.
  Each is a normal Route Handler protected by a `CRON_SECRET` bearer
  token, meant to be invoked by an external scheduler (cron, GitHub
  Actions, a managed cron service) hitting the URL — there's no built-in
  scheduler process.

## Data model

Prisma schema (`prisma/schema.prisma`) is the single source of truth.
Notable shape decisions: soft deletes via a `deletedAt` column
(`User`, `Property`, `Room`, `Experience`, ...) rather than hard deletes,
so history/relations survive; `AdminLog` doubles as both the original
admin-action audit table and the general security audit trail (Section 6
expanded it rather than adding a second table); `RateLimitEvent` only
persists actually-blocked attempts, not every request.

## Why these choices (not restated elsewhere)

This is a monolith on purpose — a single team, a single deploy unit, and
a request volume where a service-oriented split would add operational
overhead (more deploys, more network hops, distributed transactions for
what are today single-database transactions) without a corresponding
benefit yet. The service/action split inside the monolith is what keeps
it navigable: reads and writes have distinct, predictable homes
(`services/` vs `actions/`), so "where does this query live" and "where
does this mutation live" are never a real question.
