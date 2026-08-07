"use client";

import { Suspense } from "react";
import { SessionProvider } from "next-auth/react";
import { MotionConfig } from "framer-motion";
import { Toaster } from "@/components/ui/sonner";
import { PreferencesProvider } from "@/components/providers/preferences-provider";
import { PostHogProvider } from "@/components/analytics/posthog-provider";
import { CookieConsentBanner } from "@/components/analytics/cookie-consent-banner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <PreferencesProvider>
        {/* "user" (not "always") — every framer-motion animation in the app
            (AnimatedSection's scroll-triggered fade-ups, etc.) automatically
            reduces to an instant opacity change when the OS-level
            prefers-reduced-motion setting is on, with no per-component work. */}
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
        <Toaster position="top-center" richColors />
        {/* Renders nothing (see PostHogProvider) — Suspense boundary is only
            here because it reads useSearchParams(), which requires one; a
            null fallback is invisible so this can't affect any page's
            perceived load. */}
        <Suspense fallback={null}>
          <PostHogProvider />
        </Suspense>
        <CookieConsentBanner />
      </PreferencesProvider>
    </SessionProvider>
  );
}
