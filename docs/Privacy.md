# Privacy & GDPR (Section 16)

## Cookie consent

The only "non-essential" cookie this app sets client-side is PostHog's
analytics cookie (Section 14). Session cookies (NextAuth), CSRF tokens, and
the Sentry tunnel are functionally required and aren't gated by consent.

`CookieConsentBanner` (`src/components/analytics/cookie-consent-banner.tsx`)
shows on first visit and blocks `PostHogProvider` from ever calling
`initPostHogClient()` until a choice is made — see that provider's own doc
comment. The choice is stored as a `cookie_consent` cookie (365-day
max-age, `SameSite=Lax`) for anonymous visitors, and additionally recorded
via `recordAuditLog` (`COOKIE_CONSENT_ACCEPTED`/`_REJECTED`, see
`src/actions/privacy.actions.ts`) when the visitor is signed in — an
append-only, timestamped consent trail on top of the cookie itself. The
choice can be revisited from `/dashboard/profile` at any time (rejecting
calls `posthog.opt_out_capturing()` if analytics had been running).

## Marketing preferences

`User.marketingOptIn` / `marketingOptInAt` (added this section) — explicit
opt-in, never pre-checked, matching `termsAcceptedAt`'s existing pattern.
Managed from `/dashboard/profile` via `updateMarketingPreference`, which
audit-logs the before/after value. Nothing in the app currently sends
marketing email; this is the record-keeping and UI half of the requirement
so a future marketing-email feature has something to check.

## Data export (GDPR Article 20)

`exportMyData()` (`src/actions/privacy.actions.ts`) returns a JSON snapshot
of the signed-in user's own profile, bookings, experience bookings,
reviews, wishlist, saved payment method metadata (brand/last4/expiry only —
the real card data lives in Stripe's vault and this app never sees it, see
Section 63), loyalty ledger, purchased gift cards, referral activity, and
payments. The profile page's "Export my data" button downloads this as a
`.json` file client-side. The request itself is audit-logged
(`DATA_EXPORT_REQUESTED`).

Deliberately excluded: internal-only fields (`passwordHash`,
`twoFactorSecret`, `stripeCustomerId`) and anything belonging to other
users (property listings' guest lists, other reviewers, etc.).

## Account deletion (GDPR Article 17)

`requestAccountDeletion()` (`src/actions/privacy.actions.ts`), triggered
from the profile page's "Delete account" confirmation dialog:

1. Refuses if the account has an upcoming (`PENDING`/`CONFIRMED`,
   check-in in the future) booking, or an active (`APPROVED`,
   non-deleted) property listing — deleting either out from under a
   booking or a live listing would strand the other side of it rather than
   letting the user resolve it first.
2. Detaches and removes any saved Stripe payment methods.
3. Anonymizes the `User` row: name replaced, email replaced with a
   `deleted-<id>@deleted.vovacation.com` placeholder (keeps the column's
   `@unique` constraint satisfiable), `passwordHash`/`avatar`/`phone`/
   `businessName`/2FA secret cleared, `marketingOptIn` reset, `deletedAt`
   set.
4. Signs the user out.

**Financial and transaction records are deliberately preserved, not
deleted** — `Booking`, `Payment`, `Refund`, `Review`, `LoyaltyTransaction`,
`GiftCard`, and `ReferralReward` rows all survive, now pointing at the
anonymized user row instead of a name/email. This mirrors standard
accounting/legal retention practice (tax records, dispute evidence, fraud
history) — GDPR's right to erasure doesn't require destroying records a
controller has a legal basis to keep, only the personal identifiers tied
to them.

A `signIn` callback was added to `src/lib/auth.ts` that rejects any sign-in
attempt (all providers, including Google) for a user whose `deletedAt` is
set — previously only the Credentials provider's `authorize()` ever looked
at the user row's state at all, and even that never checked `deletedAt`
directly (it happened to work for deleted/anonymized accounts only because
their `passwordHash` gets nulled out). This closes the same gap for
OAuth-linked accounts, and as a side effect also makes the existing
admin "suspend user" action (`admin-management.actions.ts`, which has
always just set `deletedAt`) actually block sign-in rather than only
looking suspended in the admin UI.

## Retention policy

- **Account PII** (name, email, phone, avatar): kept until the user
  deletes their account (see above), or indefinitely otherwise.
- **Financial/booking records**: kept indefinitely after anonymization —
  no automated purge. A jurisdiction-specific retention window (e.g. "purge
  bookings 7 years after checkout") is a policy decision for the business,
  not something inferred here; flagged as a known gap.
- **Security audit log** (`AdminLog`, Section 6): append-only, no purge
  path — needed for incident investigation. Same "no automated retention
  window yet" gap as above.
- **Rate-limit events** (Section 8): no explicit TTL either; low-cardinality
  rows (`RateLimitEvent` only persists actually-blocked attempts).
- **Backups** (Section 4): the only place with a real enforced retention
  policy today — `cleanup-backups.sh` prunes daily/weekly/monthly backups
  on a 7/4/12 rotation.

## PII inventory

| Data | Where | Notes |
| --- | --- | --- |
| Name, email, phone, avatar | `User` | anonymized on deletion |
| Password hash | `User.passwordHash` | bcrypt, never logged (see `logger.ts`'s `SECRET_KEY_PATTERN` scrubbing) |
| Payment card metadata | `SavedPaymentMethod` | brand/last4/expiry only, real card data in Stripe |
| IP address, user agent | `AdminLog`, `RateLimitEvent` | captured for security/audit purposes, see Section 6 |
| Booking guest details | `Booking` | tied to account, anonymized indirectly via `User` |
| Review text | `Review` | user-authored content, kept after account deletion (public content, not private PII once posted — matches how most review platforms treat this) |

## Known gaps

- No automated data-retention purge job for financial/audit records (see
  above) — a real production deployment needs a business/legal decision on
  retention windows before one can be built.
- No cookie-consent granularity beyond "analytics on/off" — there's only
  one non-essential cookie category today, so a full consent-management
  platform (per-vendor toggles) would be over-engineering for what this
  app actually sets.
