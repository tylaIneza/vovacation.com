"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

/**
 * Only catches errors thrown by the root layout itself (rare — the layout
 * has no data fetching, just fonts/providers) — every real page-level error
 * is caught first by the closer (marketing)/admin/partner error.tsx
 * boundaries. Next.js unmounts the root layout when this renders, so it
 * must provide its own <html>/<body> rather than relying on layout.tsx's.
 */
export default function GlobalError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error, { tags: { boundary: "global" } });
  }, [error]);

  return (
    <html lang="en">
      <body>
        <div style={{ display: "flex", minHeight: "100vh", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "1rem", padding: "1rem", textAlign: "center", fontFamily: "system-ui, sans-serif" }}>
          <h1 style={{ fontSize: "1.25rem", fontWeight: 700 }}>Something went wrong</h1>
          <p style={{ maxWidth: "28rem", color: "#666" }}>
            The application failed to load{error.digest ? ` (reference ${error.digest})` : ""}. Please try again.
          </p>
          <button
            onClick={() => unstable_retry()}
            style={{ borderRadius: "0.5rem", padding: "0.5rem 1.25rem", background: "#0f6e73", color: "#fff", border: "none", cursor: "pointer" }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
