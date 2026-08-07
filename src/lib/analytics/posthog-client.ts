"use client";

import { useSyncExternalStore } from "react";
import posthog from "posthog-js";

let initialized = false;

const CONSENT_COOKIE = "cookie_consent";
const CONSENT_MAX_AGE_DAYS = 365;

export type ConsentValue = "accepted" | "rejected";

/** Read/write helpers co-located with the PostHog init they gate, so
 * there's exactly one definition of "how consent is stored" — both
 * PostHogProvider and CookieConsentBanner import these rather than each
 * having their own cookie-parsing logic. */
export function readConsentCookie(): ConsentValue | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=([^;]*)`));
  const value = match ? decodeURIComponent(match[1]) : null;
  return value === "accepted" || value === "rejected" ? value : null;
}

const consentListeners = new Set<() => void>();

export function writeConsentCookie(value: ConsentValue) {
  const maxAge = CONSENT_MAX_AGE_DAYS * 24 * 60 * 60;
  document.cookie = `${CONSENT_COOKIE}=${value}; path=/; max-age=${maxAge}; SameSite=Lax`;
  consentListeners.forEach((listener) => listener());
}

function subscribeConsent(listener: () => void) {
  consentListeners.add(listener);
  return () => consentListeners.delete(listener);
}

/**
 * The cookie is external, client-only state — reading it directly during
 * render would mismatch the server-rendered HTML (no `document` there).
 * `useSyncExternalStore` is the primitive built for exactly this: it
 * yields `null` for the server render and the first client render (no
 * hydration mismatch), then re-renders with the real value, and — via
 * `subscribeConsent` — re-renders again whenever `writeConsentCookie` is
 * called anywhere, so CookieConsentBanner and PostHogProvider stay in
 * sync with each other without either of them polling or calling
 * `setState` inside a `useEffect`.
 */
export function useConsent(): ConsentValue | null {
  return useSyncExternalStore(subscribeConsent, readConsentCookie, () => null);
}

/** Called once consent is known to be "accepted" — never called
 * unconditionally on mount, or the cookie-consent banner would be
 * decorative rather than actually gating anything. */
export function initPostHogClient() {
  if (initialized || typeof window === "undefined") return;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return;

  posthog.init(key, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
    capture_pageview: false,
    person_profiles: "identified_only",
  });
  initialized = true;
}

export { posthog };
