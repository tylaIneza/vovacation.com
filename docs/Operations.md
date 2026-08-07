# Operations

## Business metrics (Section 15)

`src/services/admin/business-metrics.service.ts`, surfaced at the top of
`/admin/analytics`. Before this section, admin already had revenue/booking/
customer-growth trends, top destinations/hotels/hosts-by-revenue, and a
repeat-guest rate (see the rest of that page) — this section filled the
genuinely missing metrics rather than rebuilding any of that:

- **Average booking value**, **cancellation rate**, **refund rate**: direct
  aggregates over a trailing window (default 30 days), straightforward.
- **Occupancy rate**: didn't exist anywhere. Booked room-nights (from
  CONFIRMED/COMPLETED bookings, date-clipped to the window) over available
  room-nights (total room `quantity` × days in the window). Doesn't account
  for `RoomAvailability`'s per-date `isBlocked` flags — a deliberate
  approximation rather than a second query walking every date in the
  window.
- **Checkout completion rate** (the closest computable proxy for
  "conversion rate"): confirmed/completed bookings over all bookings
  created. True top-of-funnel conversion (search → booking) isn't
  queryable from persisted data — Section 13 deliberately logs search
  events rather than storing them in a table (see that section's notes) —
  so that's what PostHog's funnel tooling (Section 14) is for instead of a
  SQL query here.
- **Average customer lifetime value**: lifetime (not windowed) total
  revenue divided by total unique paying customers — the simplest honest
  average-CLV figure without a cohort/retention model.
- **Top destinations/hotels/experiences, returning customers**: already
  existed (`getPopularDestinations`, `getMostBookedProperties`,
  `getTopHostsByRevenue`, `getGuestAnalyticsSummary`'s repeat rate) —
  reused as-is, not duplicated.

Cached like the rest of `/admin/analytics`'s data (Section 11, 1-hour TTL)
— relies on that natural expiry rather than explicit invalidation on every
booking/cancellation/refund mutation, since an hour of staleness on an
admin-only aggregate dashboard is an acceptable, documented tradeoff (the
same choice the other cached admin analytics functions already made).

Day-to-day operational reference — what to check, where, and why. This
file grows as later sections of the Phase 6 hardening pass add more
operational surface (caching, search); the Database section below is
complete as of Section 10.

## Database

### Query audit (Section 10)

A systematic review of every `prisma.`/`tx.` call site in `src/services`
and `src/actions` (prior work already fixed the significant N+1s — e.g.
`getRoomsAvailability` in `booking.service.ts` batches with `groupBy` +
`Map` instead of per-row queries; that's the pattern everything below was
compared against). Findings and what was done about each:

**N+1 queries — fixed:**

- `src/services/admin/fraud.service.ts` — all three scan functions
  (`scanRapidRepeatBookings`, `scanQuickHighValueCancellations`,
  `scanReferralFarming`) called a duplicate-flag check (`prisma.fraudFlag.
  findFirst`) once per candidate inside their loops. Replaced with one
  batched `findMany({where: {..., userId/bookingId: {in: [...]}}})` before
  each loop, building a `Set` to check against — same idempotency
  guarantee, one query instead of N.

**N+1 queries — reviewed, deliberately not changed:**

- `src/services/referral.service.ts`'s `grantReferralRewardIfEligibleTx`,
  called once per booking from `completePastBookings` in
  `booking-lifecycle.service.ts`, does two sequential `tx.user.findUnique`
  calls per invocation. Each booking's completion runs in its own
  `$transaction` (by design — one booking's referral-grant failure
  shouldn't block others, see the try/catch per stay in that loop's body).
  Pre-fetching referee/referrer data once before the loop would save two
  queries per booking, but would also mean reading `referralRewardReceived`
  *outside* the transaction that's about to grant it — two stays for the
  same referee processed in the same cron run could both see "not yet
  received" and race. `ReferralReward.refereeId` is `@unique`, so a race
  would fail loudly at the DB constraint rather than double-pay, but
  "fails loudly" beats "silently correct via a slightly slower fresh read"
  as a default. `completePastBookings`' `dueStays` is bounded to whatever
  crossed checkout since the last cron run — in practice small — so the
  2-extra-queries-per-booking cost is real but minor. Left as-is.

**Unbounded `findMany` (no `take`, table can grow indefinitely) — fixed:**

- `src/services/admin/review.service.ts`'s `getPendingReviews` — added
  `take: 100`.
- `src/services/admin/property.service.ts`'s `getAdminProperties` — added
  `take: 100`, matching its sibling admin list endpoints (bookings, users)
  which already had one.
- `src/services/admin/guest-analytics.service.ts`'s top-spenders query —
  was `payment.findMany({status: "SUCCESS"})` with **no bound at all**,
  loading every successful payment ever just to reduce it to a handful of
  numbers in JS. Rewritten as `payment.groupBy({by: ["userId"], _sum:
  {amount: true}, orderBy: {_sum: {amount: "desc"}}, take})` — the
  sum-and-rank now happens in SQL, not JS.
- `src/services/admin/analytics.service.ts`'s `getTopHostsByRevenue` — same
  unbounded-`findMany` shape, but the aggregation key (`property.ownerId`)
  isn't a direct field on `Payment`, so it can't be a single `groupBy` the
  way guest spend could. Bounded to a trailing 12-month window instead —
  keeps memory bounded and is arguably the more useful "top hosts" metric
  anyway (not needing all-time history).
- `src/services/admin/rate-limit-analytics.service.ts`'s suspicious-IP
  query — already date-bounded (7-day default window) but genuinely
  unbounded in row count during an actual attack, which is exactly the
  scenario this dashboard exists to catch. Added `take: 5000`.
- `src/services/admin/stats.service.ts`'s `getBookingsTrend` and
  `src/services/admin/analytics.service.ts`'s `getRevenueByMonth`/
  `getBookingsByMonth`/`getCustomerGrowthByMonth` — all bucket by month/day
  in JS (MySQL date-truncation needs raw SQL for a true `groupBy`-by-month,
  which these deliberately avoid). Already date-scoped (6–14 day/month
  windows); added defensive `take` bounds (10,000–50,000) as cheap
  insurance rather than trusting the date filter alone to stay small
  forever.

**Unbounded `findMany` — reviewed, not flagged:** every `userId`/`ownerId`-
scoped query (a user's own bookings/reviews/gift cards/loyalty history, a
partner's own properties) is bounded by "one account's own data," which
doesn't grow without bound the way a whole-table admin query does.
Admin-curated catalog tables (experiences, destinations, deals, coupons)
are low-cardinality by nature — not flagged either.

**Deep/wide `include` chains (3+ levels):** none found. The deepest
anywhere is 2 levels (a property's rooms, each with images/availability/
bookings) — reviewed and considered reasonable for what each call site
actually needs.

**Redundant queries in the same function:** one minor case —
`rate-limit-analytics.service.ts`'s `getRateLimitSummary` runs two
overlapping `rateLimitEvent.findMany` calls in the same date window (one
for `recentEvents`, one for the suspicious-IP computation). Left as-is;
worth merging if this page's query volume ever becomes a real concern, but
not now (both are now `take`-bounded, see above).

### Indexes

Every foreign key and every field this codebase actually filters or sorts
by already has a matching `@@index` in `prisma/schema.prisma` — confirmed
alongside the query audit above (each new/reviewed query's `where`/
`orderBy` fields were checked against the schema's index list). No missing
indexes found.

**Unused indexes**: not something determinable from source code alone —
that needs real production query-log analysis (`EXPLAIN` on the queries
this app actually runs, or a MySQL `sys.schema_unused_indexes`-style
report against real traffic), which requires a live database with real
usage history this environment doesn't have. Revisit once there's
production query telemetry (see `Monitoring.md`'s OpenTelemetry section)
to look at.

## Search (Section 13)

`src/services/search.service.ts` was already well-optimized from prior
work (bounded candidate windows for in-memory-ranked sorts, a real
`count()` for pagination totals, DB-level filter pushdown — see the
module's own doc comment). This pass reviewed it against the fuller ask:

- **Query optimization**: already done, no changes needed.
- **Caching**: `getSearchableDestinations` (autocomplete data) now goes
  through the Redis cache added in Section 11.
- **Autocomplete**: existed on the homepage's hero search bar
  (`DestinationCombobox`) but **not on the `/search` results page itself**
  — once there, a guest had no way to change destination without
  navigating back to "/". Fixed: new `search-destination-bar.tsx` reuses
  the same `DestinationCombobox` (and so the same cached data), added to
  the top of the search results page.
- **Search analytics**: didn't exist at all — no logging of what people
  actually search for. Added a `logger.info("search.performed", {...})`
  call in `searchProperties` (destination, sort, result count, and an
  explicit zero-results flag — the signal actually worth watching:
  "people are searching for somewhere this marketplace has no inventory
  in yet"). Log lines, not a database table — see the note on
  `RateLimitEvent` in Section 8 for the pattern this *didn't* reuse: search
  volume is much higher-frequency, lower-severity data than a blocked
  security event, and doesn't need to be queryable in an admin UI the same
  way.
- **Trending destinations / popular searches**: `getPopularDestinations`
  (`destination.service.ts`) already ranks by actual booking volume, not
  raw search-query frequency. Deliberately not replaced with a
  search-query-frequency ranking — booking volume is a better trending
  signal for a marketplace (immune to bot/typo noise in raw search
  strings, and "trending" should mean "people are actually staying here,"
  not just "people typed this").
- **Misspelling tolerance**: genuinely still a gap. MySQL `LIKE
  '%term%'` (what `buildPropertyWhere` uses) tolerates truncation
  ("Kigal" still matches "Kigali") but not transposition/substitution
  typos ("Kigla" doesn't). A real fix needs either a trigram/fuzzy index
  or an external search service (Algolia, Meilisearch, Elasticsearch) —
  meaningful new infrastructure this hardening pass deliberately didn't
  add (see the "don't introduce unnecessary dependencies" rule). Applied a
  smaller, real fix instead: destination input is now normalized
  (collapsing internal whitespace) before matching, which doesn't fix
  typos but does fix a class of near-misses that were previously silent
  zero-result searches for no good reason.

## Currency conversion (real FX rates)

`src/lib/currency/exchange-rate.ts` — fetches live rates from
Frankfurter (frankfurter.dev, free, no API key, ECB-sourced), cached
server-side an hour at a time (Section 11's cache layer — rates only
move once a day, so this is generous headroom, not staleness risk). A
public `GET /api/exchange-rates?base=USD` route exposes this to the
client, since the guest's selected display currency
(`usePreferences()`, `src/components/layout/currency-selector.tsx`)
lives in `localStorage` and Server Components can't read it.

Before this, the currency selector was purely decorative — it saved a
preference that nothing else in the app ever read; every price on the
site rendered in the property/room's own stored native currency (almost
always USD) regardless of what the guest picked. `ConvertedPrice`
(`src/components/layout/converted-price.tsx`) closes that gap for the
three genuinely browsing-context price displays — `property-card.tsx`,
`property-result-card.tsx` (search results), `room-card.tsx` (hotel
detail page) — showing a "≈ [converted amount]" estimate in the guest's
chosen currency when a rate is available, with a tooltip stating the
real charge currency, and falling back to the plain native amount
instantly (no loading spinner, no layout shift) whenever the currencies
already match or a rate can't be fetched.

**Deliberately not wired into checkout** (`checkout-form.tsx`,
`experience-checkout-form.tsx`) or anywhere money actually moves —
Stripe always charges in the room/experience's native currency
regardless of display preference, and showing a converted number at the
point of payment risks looking like a promise about what will actually
be charged. `formatCurrency` (the pre-existing, unconverted formatter)
is untouched everywhere else — admin dashboards, invoices, emails,
audit logs all continue to show the true, authoritative amount, which is
what those contexts need.
