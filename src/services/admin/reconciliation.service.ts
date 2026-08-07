import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { logger } from "@/lib/logger";

/**
 * Reconciles our own book of Payment/ExperiencePayment rows against what
 * Stripe actually recorded for each one — not a full account-wide Stripe
 * export, which would be unbounded and mostly irrelevant. Every local
 * payment with a transactionId (a Checkout Session id) is checked against
 * that same session on Stripe's side, so this only ever validates payments
 * we already believe happened, surfacing the case that matters most: our
 * webhook missed something and the two sides drifted apart.
 *
 * Read-only — flags mismatches for a human to act on (usually via the
 * existing refund/booking-status tools), never silently "fixes" anything
 * itself.
 */

export type ReconciliationOutcome =
  | "match"
  | "status_mismatch"
  | "amount_mismatch"
  | "not_found_on_stripe"
  | "check_failed";

export interface ReconciliationRow {
  kind: "stay" | "experience";
  paymentId: string;
  bookingNumber: string;
  transactionId: string;
  localStatus: string;
  localAmount: number;
  currency: string;
  stripePaymentStatus: string | null;
  stripeAmountTotal: number | null;
  outcome: ReconciliationOutcome;
  detail: string;
}

function centsToAmount(cents: number | null): number | null {
  return cents == null ? null : cents / 100;
}

async function checkSession(transactionId: string) {
  try {
    const session = await stripe.checkout.sessions.retrieve(transactionId);
    return { session, error: null as string | null };
  } catch (error) {
    return { session: null, error: error instanceof Error ? error.message : "Stripe lookup failed" };
  }
}

function evaluateRow(params: {
  localStatus: string;
  localAmount: number;
  stripePaymentStatus: string | null;
  stripeAmountTotal: number | null;
  stripeError: string | null;
}): { outcome: ReconciliationOutcome; detail: string } {
  if (params.stripeError) {
    return { outcome: "check_failed", detail: params.stripeError };
  }
  if (params.stripePaymentStatus === null) {
    return { outcome: "not_found_on_stripe", detail: "No matching Checkout Session on Stripe" };
  }

  const stripeSaysPaid = params.stripePaymentStatus === "paid" || params.stripePaymentStatus === "no_payment_required";
  const localSaysPaid = params.localStatus === "SUCCESS";
  if (stripeSaysPaid !== localSaysPaid) {
    return {
      outcome: "status_mismatch",
      detail: `Local status is ${params.localStatus} but Stripe payment_status is ${params.stripePaymentStatus}`,
    };
  }

  if (params.stripeAmountTotal != null && Math.abs(params.stripeAmountTotal - params.localAmount) > 0.01) {
    return {
      outcome: "amount_mismatch",
      detail: `Local amount ${params.localAmount} does not match Stripe amount ${params.stripeAmountTotal}`,
    };
  }

  return { outcome: "match", detail: "OK" };
}

export interface ReconciliationReport {
  configured: boolean;
  checkedCount: number;
  rows: ReconciliationRow[];
}

export async function reconcilePayments(days = 7, limit = 50): Promise<ReconciliationReport> {
  if (!process.env.STRIPE_SECRET_KEY) {
    return { configured: false, checkedCount: 0, rows: [] };
  }

  const since = new Date(Date.now() - days * 86_400_000);

  const [stayPayments, experiencePayments] = await Promise.all([
    prisma.payment.findMany({
      where: { transactionId: { not: null }, createdAt: { gte: since }, provider: "stripe" },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: { booking: { select: { bookingNumber: true } } },
    }),
    prisma.experiencePayment.findMany({
      where: { transactionId: { not: null }, createdAt: { gte: since }, provider: "stripe" },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: { experienceBooking: { select: { bookingNumber: true } } },
    }),
  ]);

  const rows: ReconciliationRow[] = [];

  await Promise.all(
    stayPayments.map(async (payment) => {
      const { session, error } = await checkSession(payment.transactionId!);
      const { outcome, detail } = evaluateRow({
        localStatus: payment.status,
        localAmount: payment.amount.toNumber(),
        stripePaymentStatus: session?.payment_status ?? null,
        stripeAmountTotal: centsToAmount(session?.amount_total ?? null),
        stripeError: error,
      });
      rows.push({
        kind: "stay",
        paymentId: payment.id,
        bookingNumber: payment.booking.bookingNumber,
        transactionId: payment.transactionId!,
        localStatus: payment.status,
        localAmount: payment.amount.toNumber(),
        currency: payment.currency,
        stripePaymentStatus: session?.payment_status ?? null,
        stripeAmountTotal: centsToAmount(session?.amount_total ?? null),
        outcome,
        detail,
      });
    }),
  );

  await Promise.all(
    experiencePayments.map(async (payment) => {
      const { session, error } = await checkSession(payment.transactionId!);
      const { outcome, detail } = evaluateRow({
        localStatus: payment.status,
        localAmount: payment.amount.toNumber(),
        stripePaymentStatus: session?.payment_status ?? null,
        stripeAmountTotal: centsToAmount(session?.amount_total ?? null),
        stripeError: error,
      });
      rows.push({
        kind: "experience",
        paymentId: payment.id,
        bookingNumber: payment.experienceBooking.bookingNumber,
        transactionId: payment.transactionId!,
        localStatus: payment.status,
        localAmount: payment.amount.toNumber(),
        currency: payment.currency,
        stripePaymentStatus: session?.payment_status ?? null,
        stripeAmountTotal: centsToAmount(session?.amount_total ?? null),
        outcome,
        detail,
      });
    }),
  );

  rows.sort((a, b) => (a.outcome === "match" ? 1 : 0) - (b.outcome === "match" ? 1 : 0));

  const mismatches = rows.filter((r) => r.outcome !== "match").length;
  logger.info("admin.reconciliation.run", { checked: rows.length, mismatches });

  return { configured: true, checkedCount: rows.length, rows };
}
