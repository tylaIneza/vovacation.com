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
type LogLevel = "info" | "warn" | "error";
type LogContext = Record<string, unknown>;

const SECRET_KEY_PATTERN = /password|secret|token|authorization|api[_-]?key/i;

function redact(context: LogContext): LogContext {
  const safe: LogContext = {};
  for (const [key, value] of Object.entries(context)) {
    safe[key] = SECRET_KEY_PATTERN.test(key) ? "[redacted]" : value;
  }
  return safe;
}

function write(level: LogLevel, event: string, context: LogContext) {
  const line = JSON.stringify({ level, event, time: new Date().toISOString(), ...redact(context) });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

export const logger = {
  info: (event: string, context: LogContext = {}) => write("info", event, context),
  warn: (event: string, context: LogContext = {}) => write("warn", event, context),
  error: (event: string, context: LogContext = {}) => write("error", event, context),
};
