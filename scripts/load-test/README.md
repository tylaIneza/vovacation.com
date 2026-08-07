# Load testing

[k6](https://k6.io) scripts — not an npm dependency (there's no k6 npm
package worth depending on; install the k6 binary separately per
[k6's install docs](https://grafana.com/docs/k6/latest/set-up/install-k6/)).
None of these have been run against a real deployment from this
environment — no k6 binary and no live staging environment were available
here. They're written carefully against k6's documented scripting API and
reviewed for correctness, not verified by an actual run. Run them yourself
against a real staging environment before trusting the numbers.

## Scripts

| Script | What it exercises | Target VUs |
|---|---|---|
| `browse.js` | Anonymous browsing: home, search, property detail, destination page | Up to 10,000 |
| `search.js` | Search/filter API paths specifically (see Section 13, search optimization) | Up to 5,000 |
| `auth-flow.js` | Login page load + a real login POST against a seeded test account | Up to 1,000 |
| `checkout-readonly.js` | Property → room selection → checkout page load, **read-only** | Up to 2,000 |
| `api-health.js` | `/api/health` — cheap, useful as a baseline/warm-up check | Up to 500 |

`checkout-readonly.js` deliberately stops before submitting the booking
form — actually completing `createBooking` under load would create real
`PENDING` booking rows (holding room inventory for
`PENDING_HOLD_MINUTES`, see `src/services/booking.service.ts`) and,
depending on Stripe key mode, real Checkout Sessions. Load-testing the full
write path needs a dedicated test property/room pool and Stripe test-mode
keys, deliberately out of scope for a first pass — see "Extending to the
full write path" below.

## Running

```bash
# Point at a real staging deployment — never production, and never this
# repo's local dev server for the higher VU counts (a single `next dev`
# process will fall over long before revealing anything about the real
# deployment's behavior).
export LOAD_TEST_BASE_URL="https://staging.vovacation.com"

k6 run scripts/load-test/browse.js
k6 run scripts/load-test/search.js
k6 run scripts/load-test/api-health.js

# auth-flow.js needs a real seeded account — never point this at
# production user accounts.
export LOAD_TEST_EMAIL="loadtest@vovacation.com"
export LOAD_TEST_PASSWORD="..."
k6 run scripts/load-test/auth-flow.js
```

## What "10,000 concurrent users" means here

k6's `stages` ramp virtual users (VUs) up and down over time — each VU
repeatedly executes the script's default function, roughly approximating
one concurrent user session. `browse.js` is configured with:

```js
stages: [
  { duration: "2m", target: 1000 },
  { duration: "3m", target: 5000 },
  { duration: "5m", target: 10000 },
  { duration: "10m", target: 10000 }, // hold
  { duration: "3m", target: 0 },      // ramp down
]
```

Adjust `target`/`duration` per script to fit the actual test budget —
holding 10,000 VUs for 10 minutes against a real backend is a substantial,
costly test; start with the smaller scripts and lower stages first.

## Metrics to watch (per Section 9's ask)

k6 reports these natively at the end of a run (`k6 run` prints a summary;
`--out` can stream to a real backend like Grafana/InfluxDB/Datadog for a
live dashboard during the run):

- **Response times**: `http_req_duration` (k6 reports avg/p90/p95/p99
  automatically) — the thresholds in each script fail the run if p95
  exceeds the budget defined there.
- **Error rate**: `http_req_failed` — the fraction of requests that didn't
  get a 2xx/3xx.
- **Memory/CPU/DB connections/Redis performance**: k6 measures the
  *client* side (what a user experiences); it can't see inside the app
  process. Correlate a k6 run's timeline against:
  - `/api/health`'s `checks.memory`/`checks.disk` (Section 3) — poll it
    during the run, or scrape it if it's wired into a metrics system.
  - The OTel traces Section 2 sets up, if `OTEL_EXPORTER_OTLP_ENDPOINT` is
    pointed at a real collector — DB query spans and their durations are
    what would surface a connection-pool exhaustion or a slow query under
    load.
  - MySQL's own `SHOW PROCESSLIST` / `SHOW STATUS LIKE
    'Threads_connected'` for real-time DB connection counts during the
    run.
  - Redis's `INFO` command (`connected_clients`, `used_memory`,
    `instantaneous_ops_per_sec`) if Redis is configured.

## Known likely bottlenecks (static analysis, not measured)

Without a real run, here's what a code-level review of this app's
architecture flags as the most probable limits under real load, in rough
order of likely impact:

1. **Single application instance, no horizontal scaling** — `Dockerfile`
   builds one `output: "standalone"` container; nothing in this repo
   describes running more than one behind a load balancer. This is the
   single biggest ceiling on concurrent throughput, full stop.
2. **`createBooking`'s Serializable transaction** (`src/actions/
   booking.actions.ts`) — correct and necessary for double-booking
   prevention (see `assertRoomAvailableTx`), but Serializable isolation is
   MySQL's most contended level; many concurrent bookings for the *same*
   popular room/date range will serialize against each other and some will
   abort-and-retry-or-fail. This is a deliberate correctness tradeoff, not
   a bug — but it's where checkout throughput will bend first under load,
   worth watching specifically if `checkout-readonly.js` is ever extended
   to the real write path.
3. **No connection pooling configuration reviewed for the MariaDB driver
   adapter** (`@prisma/adapter-mariadb`, see `src/lib/prisma.ts`) — default
   pool sizes are usually conservative; under real concurrent load this is
   a likely first place to see `P2024` (connection pool timeout) errors.
   See Section 10's query audit for the query-level half of this; the
   pool-size half needs a real load test to tune correctly, not guessed.
4. **Redis is optional and falls back to in-process memory** (`src/lib/
   redis.ts`, `src/lib/rate-limit.ts`) — fine for a single instance, but if
   #1 above is ever addressed (multiple app instances behind a load
   balancer) without also provisioning Redis, rate limiting and the email
   retry queue silently become per-instance instead of shared, which is a
   correctness gap under horizontal scaling specifically, not raw load.
