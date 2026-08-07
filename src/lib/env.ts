/**
 * Vars the app cannot function correctly without, in any environment —
 * there is no existing graceful-degradation path for either of these (a
 * missing DATABASE_URL used to only surface later as an opaque connection
 * error deep in a request; NextAuth needs NEXTAUTH_SECRET to sign sessions
 * at all). Validated eagerly (see instrumentation.ts) instead of that
 * silent-fallback behavior.
 */
const REQUIRED_VARS = ["DATABASE_URL", "NEXTAUTH_SECRET"] as const;

/**
 * Vars that are genuinely optional in local development — stripe.ts,
 * cloudinary.ts, and the webhook route all already degrade gracefully
 * without these (the lazy-throwing Proxy in stripe.ts, "Image uploads
 * aren't configured yet", the webhook's 501 response) — confirmed against
 * this project's own .env, which runs locally with Stripe unset. A real
 * deployment silently running without payments/webhook verification/image
 * uploads configured is a production bug waiting to happen, though — so
 * these are only enforced outside development.
 */
const REQUIRED_IN_PRODUCTION_VARS = [
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "CRON_SECRET",
] as const;

function findMissing(names: readonly string[]): string[] {
  return names.filter((name) => !process.env[name]);
}

/**
 * Fails application startup with one clear, complete error listing every
 * missing variable — never a silent fallback. Called once from
 * instrumentation.ts's register(), which Next.js runs at server start, not
 * at build time (the Docker build stage has no secrets available — see
 * Dockerfile — so validating here instead of at module import keeps the
 * image buildable while still failing fast the moment the server boots).
 */
export function validateEnv(): void {
  const missing = [
    ...findMissing(REQUIRED_VARS),
    ...(process.env.NODE_ENV === "production" ? findMissing(REQUIRED_IN_PRODUCTION_VARS) : []),
  ];

  if (missing.length > 0) {
    throw new Error(
      `Environment validation failed — refusing to start. Missing: ${missing.join(", ")}\n` +
        "Check .env against .env.example (see README's Environment Variables section).",
    );
  }
}
