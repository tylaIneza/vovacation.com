"use client";

import { ErrorState } from "@/components/brand/error-state";

export default function PartnerError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return <ErrorState error={error} retry={unstable_retry} section="partner dashboard" homeHref="/partner/dashboard" />;
}
