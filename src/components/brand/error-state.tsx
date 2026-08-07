"use client";

import { useEffect } from "react";
import Link from "next/link";
import * as Sentry from "@sentry/nextjs";
import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  error: Error & { digest?: string };
  /** Re-fetches and re-renders the segment — see error.tsx's own doc comment for why this is preferred over a plain reset(). */
  retry: () => void;
  /** Section name shown in the message, e.g. "admin dashboard" — keeps the message honest about where the error was, without exposing the raw error to the user. */
  section?: string;
  homeHref?: string;
}

/** Shared body for every error.tsx boundary — see the doc comment on error.tsx itself for the props Next.js passes in. */
export function ErrorState({ error, retry, section, homeHref = "/" }: ErrorStateProps) {
  useEffect(() => {
    // Server Component errors already arrive here with a generic message —
    // only the digest is safe/useful to show; the full error still lands in
    // server logs (see logger.ts) via Next's own error handling upstream of
    // this client boundary.
    console.error(`[error-boundary${section ? `:${section}` : ""}]`, error);
    Sentry.captureException(error, { tags: { boundary: section ?? "root" } });
  }, [error, section]);

  return (
    <div className="flex min-h-[50vh] w-full flex-col items-center justify-center gap-4 px-4 text-center">
      <h2 className="font-display text-xl font-bold">Something went wrong</h2>
      <p className="max-w-md text-sm text-muted-foreground">
        {section ? `We hit a problem loading this ${section}.` : "We hit an unexpected problem."} Please try
        again — if it keeps happening, contact support{error.digest ? ` with reference ${error.digest}` : ""}.
      </p>
      <div className="flex gap-3">
        <Button onClick={retry}>Try again</Button>
        <Button variant="outline" asChild>
          <Link href={homeHref}>Go home</Link>
        </Button>
      </div>
    </div>
  );
}
