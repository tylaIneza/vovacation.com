/**
 * Structured logging for the events that matter operationally — booking,
 * payment, refund, login, registration, admin changes, Stripe webhooks.
 * One JSON line per event so a log aggregator can parse/filter/alert on
 * `event` and the context fields, instead of grepping free-text strings.
 *
 * This complements, rather than replaces, the existing diagnostic
 * console.error calls in src/lib/auth.ts and the per-service empty-catch
 * blocks — those stay as they are (see the code-quality audit for that
 * separate cleanup). This is specifically for the named event categories
 * above.
 */
import * as Sentry from "@sentry/nextjs";

type LogLevel = "info" | "warn" | "error";
type LogContext = Record<string, unknown>;

/** Exported so sentry-scrub.ts's beforeSend reuses this exact definition
 * instead of a second copy of "what looks like a secret". */
export const SECRET_KEY_PATTERN = /password|secret|token|authorization|api[_-]?key/i;

function redact(context: LogContext): LogContext {
  const safe: LogContext = {};
  for (const [key, value] of Object.entries(context)) {
    safe[key] = SECRET_KEY_PATTERN.test(key) ? "[redacted]" : value;
  }
  return safe;
}

function write(level: LogLevel, event: string, context: LogContext) {
  const redacted = redact(context);
  const line = JSON.stringify({ level, event, time: new Date().toISOString(), ...redacted });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);

  // Fans every already-instrumented warn/error call site in the app
  // (booking, payment, refund, auth, webhooks, Redis, Cloudinary — see the
  // event names passed at each call site) out to Sentry, instead of
  // hand-wiring Sentry into dozens of individual files. Sentry.captureMessage
  // is a no-op when SENTRY_DSN isn't configured (see sentry.*.config.ts).
  if (level === "error" || level === "warn") {
    Sentry.captureMessage(event, { level: level === "error" ? "error" : "warning", extra: redacted });
  }
}

export const logger = {
  info: (event: string, context: LogContext = {}) => write("info", event, context),
  warn: (event: string, context: LogContext = {}) => write("warn", event, context),
  error: (event: string, context: LogContext = {}) => write("error", event, context),
};
