/**
 * Base of the app's error hierarchy. `expose` controls whether `.message` is
 * safe to show a user directly (validation/authorization/payment errors
 * are) or must be swapped for a generic message server-side (database
 * errors, and anything unclassified) — see toUserMessage().
 *
 * This is additive to, not a replacement for, the existing
 * UnauthorizedError/ForbiddenError in src/lib/authorization.ts — those are
 * load-bearing across every admin/partner action already and are left
 * exactly as they are. toUserMessage() below recognizes both families.
 */
export class AppError extends Error {
  readonly statusCode: number;
  readonly expose: boolean;

  constructor(message: string, options?: { statusCode?: number; expose?: boolean; cause?: unknown }) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = "AppError";
    this.statusCode = options?.statusCode ?? 500;
    this.expose = options?.expose ?? true;
  }
}

export class ValidationError extends AppError {
  constructor(message = "Invalid input", cause?: unknown) {
    super(message, { statusCode: 400, expose: true, cause });
    this.name = "ValidationError";
  }
}

export class AuthorizationError extends AppError {
  constructor(message = "You don't have permission to do this", cause?: unknown) {
    super(message, { statusCode: 403, expose: true, cause });
    this.name = "AuthorizationError";
  }
}

export class PaymentError extends AppError {
  constructor(message = "Payment could not be processed. Please try again or use a different card.", cause?: unknown) {
    super(message, { statusCode: 402, expose: true, cause });
    this.name = "PaymentError";
  }
}

/**
 * Database/infrastructure failures are never shown verbatim — the real
 * message may contain connection strings, table names, or query shape.
 * `expose: false` so toUserMessage() always swaps it for a generic message.
 */
export class DatabaseError extends AppError {
  constructor(message = "A database error occurred", cause?: unknown) {
    super(message, { statusCode: 500, expose: false, cause });
    this.name = "DatabaseError";
  }
}

import { UnauthorizedError, ForbiddenError } from "@/lib/authorization";

/** The message safe to render to an end user for any thrown value — never the raw error. */
export function toUserMessage(error: unknown): string {
  if (error instanceof UnauthorizedError || error instanceof ForbiddenError) return error.message;
  if (error instanceof AppError) return error.expose ? error.message : "Something went wrong. Please try again.";
  return "Something went wrong. Please try again.";
}
