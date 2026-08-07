# Performance

## What's already in place (prior work, not this pass)

- **ISR** on marketing/property/destination/experience pages — `revalidate`
  exports throughout `src/app/(marketing)/`, plus on-demand
  `revalidatePath`/`revalidateTag` calls from every admin/partner mutation
  that changes the underlying data (see individual action files).
- **N+1 query fixes** across list/detail services — batched `groupBy`/
  `findMany` + in-memory `Map` joins instead of per-row queries (see
  `getRoomsAvailability` in `src/services/booking.service.ts` for the
  pattern, reused throughout `src/services/admin/*.ts`).
- **Image optimization** via a custom Cloudinary loader (`next.config.ts`'s
  `images.loader`) — see Section 12 below for this pass's review of it.
- **Suspense boundaries + loading.tsx/error.tsx** on slower routes so a
  single slow data source doesn't block an entire page.

## This pass's additions

### Slow-query logging

`src/lib/prisma.ts` logs any query at or above 200ms via `logger.warn`
(which also reaches Sentry — see `Monitoring.md`). This is a lighter-weight
alternative to full span-level Prisma tracing: enabling that needs Prisma's
`tracing` preview feature and `@prisma/instrumentation`, a schema/config
change deliberately out of scope this pass (see `src/lib/prisma.ts`'s
comment on the `$on("query", ...)` handler).

### OpenTelemetry

`registerOTel()` in `src/instrumentation.ts` (Section 2) makes Next's own
framework-level instrumentation emit spans for route handlers, Server
Actions, rendering, and fetch calls automatically. `p95`/`p99` numbers need
a real OTel backend consuming `OTEL_EXPORTER_OTLP_ENDPOINT` — the SDK-side
instrumentation exists; no dashboard does, since this environment can't
stand one up. See `Monitoring.md`.

### Load testing

`scripts/load-test/` has k6 scripts for browse/search/auth/checkout-page
journeys, staged up to a 10,000-VU target. **Not run from this
environment** — no k6 binary, no live staging deployment to point them at.
See `scripts/load-test/README.md` for how to run them for real, what
metrics to watch, and a static (code-review-based, not measured) analysis
of the most likely bottlenecks:

1. Single application instance, no horizontal scaling configured anywhere
   in this repo.
2. `createBooking`'s Serializable-isolation transaction — correct and
   necessary (prevents double-booking), but the most contended isolation
   level; concurrent bookings for the same room/date range will serialize.
3. MariaDB driver adapter connection pool sizing hasn't been tuned against
   real concurrent load (default settings only).
4. Redis is optional and falls back to per-process memory — fine
   single-instance, a correctness gap if horizontal scaling is ever added
   without also provisioning Redis.

### Cloudinary image optimization (Section 12)

Reviewed `src/lib/cloudinary-image-loader.ts` (the custom `next/image`
loader wired in via `next.config.ts`'s `images.loader: "custom"`) against
the ask — most of it was already correct, from the earlier session phase
that built it:

- **WebP/AVIF auto-format**: already covered, and arguably better than a
  static `next/image` `formats` list — `f_auto` in the loader's
  transformation string content-negotiates the best format per browser at
  Cloudinary's CDN edge.
- **Responsive sizes**: already covered — `next/image` calls the loader
  once per breakpoint in the `sizes` prop, each getting its own `w_${width}`
  transformation, which is finer-grained than a fixed thumbnail/medium/
  large preset set.
- **CDN delivery/caching**: inherent to Cloudinary's own CDN (long
  `Cache-Control` on transformation URLs by default) — nothing to
  configure app-side.
- **Lazy loading**: already covered on every reviewed component —
  `next/image` lazy-loads by default unless `priority` is set, and the
  above-the-fold cards (first item in a grid, property gallery hero)
  already correctly set `priority`/skip `loading="lazy"`.
- **Blur placeholders**: genuinely missing — added. `src/lib/
  image-placeholder.ts` is a shared inline-SVG shimmer used as `next/
  image`'s `blurDataURL` (Cloudinary images are remote, so Next can't
  auto-generate one the way it does for local/static imports). Wired into
  the five components that render property/room/destination photos
  (`property-card.tsx`, `property-result-card.tsx`, `destination-card.tsx`,
  `room-card.tsx`, `property-gallery.tsx`). A shared shimmer rather than a
  real per-image blur (which would need fetching + base64-encoding an
  actual Cloudinary thumbnail per image, or a stored blurhash per Image
  row) — the shared version still gets the actual benefit (no layout
  shift, no jarring pop-in) without that extra infrastructure.

Two components use raw `<img>` instead of `next/image`
(`review-card.tsx`'s reviewer avatar, `hotel/[slug]/page.tsx`'s host
avatar) — both small, fixed-size, already-existing choices from before
this pass, left as-is; they're not the large photos this section is about.

## Known N+1 / query patterns reviewed this pass

See `docs/Operations.md`'s "Database" section for Section 10's full query
audit — this file covers the load/runtime-performance angle, that one
covers the query-correctness/index angle.
