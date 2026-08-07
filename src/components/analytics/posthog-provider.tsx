"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { initPostHogClient, posthog, useConsent } from "@/lib/analytics/posthog-client";

/**
 * Mounted once in the root layout. `capture_pageview: false` at init time
 * (see posthog-client.ts) plus this effect is the documented PostHog
 * pattern for Next.js App Router — automatic pageview capture fires on
 * full page loads only, missing every client-side navigation between
 * routes, so a route-change effect is needed instead.
 *
 * Only initializes/captures once `useConsent()` reports "accepted" — a
 * returning visitor who accepted last time shouldn't see the banner
 * again, but this provider still needs to respect that stored choice
 * rather than unconditionally starting analytics on every mount, which
 * would make the banner decorative instead of an actual gate. `useConsent`
 * (backed by `useSyncExternalStore`) re-renders this component the moment
 * CookieConsentBanner writes a new choice, so accepting takes effect
 * immediately without a reload.
 */
export function PostHogProvider() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const consent = useConsent();
  const consented = consent === "accepted";

  useEffect(() => {
    if (consented) initPostHogClient();
  }, [consented]);

  useEffect(() => {
    if (!consented || !pathname) return;
    const url = searchParams.size > 0 ? `${pathname}?${searchParams.toString()}` : pathname;
    posthog.capture("$pageview", { $current_url: url });
  }, [consented, pathname, searchParams]);

  useEffect(() => {
    // Links this browser's anonymous pre-login activity (searches, page
    // views) to the real user id once known — the same distinctId
    // captureEvent() (posthog-server.ts) uses server-side, so client and
    // server events for the same user land on one PostHog person.
    if (consented && session?.user?.id) posthog.identify(session.user.id);
  }, [consented, session?.user?.id]);

  return null;
}
