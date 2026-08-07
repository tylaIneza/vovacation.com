"use client";

import { Button } from "@/components/ui/button";
import { initPostHogClient, posthog, useConsent, writeConsentCookie, type ConsentValue } from "@/lib/analytics/posthog-client";
import { recordCookieConsent } from "@/actions/privacy.actions";

/**
 * Blocks PostHog's own client init (see posthog-client.ts / posthog-provider.tsx)
 * until a choice is made — analytics is the only "non-essential" cookie this
 * app sets client-side (Sentry/session/CSRF cookies are functionally
 * required, not something a consent banner is meant to gate). Rejecting
 * just never calls initPostHogClient(); no analytics cookie is ever set,
 * nothing to "undo".
 *
 * Consent choice is recorded two ways: always as a cookie (works for
 * anonymous visitors, no identity to attach a DB row to yet), and
 * additionally via recordAuditLog (see privacy.actions.ts) when the
 * visitor is signed in — the same append-only trail Section 6 built,
 * which is exactly what "consent logging" needs: a timestamped, immutable
 * record of what was agreed to and when.
 *
 * `useConsent()` (useSyncExternalStore-backed, see posthog-client.ts)
 * resolves to `null` for both the server render and the very first client
 * render — nothing flashes before the cookie is actually read — then
 * updates to the real stored value with no manual effect/setState needed.
 */
export function CookieConsentBanner() {
  const choice = useConsent();

  function handleChoice(value: ConsentValue) {
    writeConsentCookie(value);
    if (value === "accepted") initPostHogClient();
    else posthog.opt_out_capturing();
    void recordCookieConsent(value);
  }

  if (choice !== null) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card p-4 shadow-lg sm:p-6">
      <div className="mx-auto flex max-w-4xl flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          We use analytics cookies to understand how the site is used. See our{" "}
          <a href="/legal/privacy" className="underline hover:text-foreground">
            privacy policy
          </a>{" "}
          for details. You can change this choice anytime from your profile.
        </p>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={() => handleChoice("rejected")}>
            Reject
          </Button>
          <Button size="sm" onClick={() => handleChoice("accepted")}>
            Accept
          </Button>
        </div>
      </div>
    </div>
  );
}
