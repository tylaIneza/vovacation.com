import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";

/**
 * We never see or store raw card numbers — Stripe.js collects the card
 * directly on the client (see add-payment-method-form.tsx) and only a
 * SetupIntent id ever reaches the server. What we persist here is Stripe's
 * own safe-to-display metadata (brand/last4/expiry) for a PaymentMethod
 * Stripe already vaulted, keyed by stripePaymentMethodId — this table is a
 * display/management cache, Stripe is the actual source of truth.
 */

export async function getOrCreateStripeCustomer(userId: string): Promise<string> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { stripeCustomerId: true, email: true, firstName: true, lastName: true },
  });
  if (user.stripeCustomerId) return user.stripeCustomerId;

  const customer = await stripe.customers.create({
    email: user.email,
    name: `${user.firstName} ${user.lastName}`.trim(),
    metadata: { userId },
  });

  await prisma.user.update({ where: { id: userId }, data: { stripeCustomerId: customer.id } });
  return customer.id;
}

export async function createSetupIntentForUser(userId: string) {
  const customerId = await getOrCreateStripeCustomer(userId);
  const setupIntent = await stripe.setupIntents.create({
    customer: customerId,
    automatic_payment_methods: { enabled: true },
  });
  return { clientSecret: setupIntent.client_secret };
}

export async function getUserSavedPaymentMethods(userId: string) {
  return prisma.savedPaymentMethod.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
}

/**
 * Called client-side right after stripe.confirmSetup() resolves — there's
 * no money at stake here (SetupIntents are $0), so unlike a real charge we
 * don't need to wait on the webhook as the source of truth; we just
 * re-verify the SetupIntent's own status with Stripe before trusting it,
 * the same "never trust the client's claim" rule applied everywhere else
 * in this codebase (coupons, gift cards, loyalty).
 */
export async function saveConfirmedSetupIntent(userId: string, setupIntentId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { stripeCustomerId: true } });

  const setupIntent = await stripe.setupIntents.retrieve(setupIntentId);
  if (setupIntent.status !== "succeeded") {
    return { success: false as const, error: "Card setup did not complete" };
  }
  if (setupIntent.customer !== user.stripeCustomerId) {
    return { success: false as const, error: "This card setup doesn't belong to your account" };
  }

  const paymentMethodId =
    typeof setupIntent.payment_method === "string" ? setupIntent.payment_method : setupIntent.payment_method?.id;
  if (!paymentMethodId) {
    return { success: false as const, error: "No payment method was attached" };
  }

  const paymentMethod = await stripe.paymentMethods.retrieve(paymentMethodId);
  if (!paymentMethod.card) {
    return { success: false as const, error: "Only card payment methods are supported" };
  }

  const existingCount = await prisma.savedPaymentMethod.count({ where: { userId } });

  const saved = await prisma.savedPaymentMethod.upsert({
    where: { stripePaymentMethodId: paymentMethodId },
    update: {
      brand: paymentMethod.card.brand,
      last4: paymentMethod.card.last4,
      expMonth: paymentMethod.card.exp_month,
      expYear: paymentMethod.card.exp_year,
    },
    create: {
      userId,
      stripePaymentMethodId: paymentMethodId,
      brand: paymentMethod.card.brand,
      last4: paymentMethod.card.last4,
      expMonth: paymentMethod.card.exp_month,
      expYear: paymentMethod.card.exp_year,
      isDefault: existingCount === 0,
    },
  });

  return { success: true as const, savedPaymentMethod: saved };
}

export async function setDefaultPaymentMethod(userId: string, id: string) {
  const method = await prisma.savedPaymentMethod.findFirst({ where: { id, userId } });
  if (!method) return { success: false as const, error: "Payment method not found" };

  await prisma.$transaction([
    prisma.savedPaymentMethod.updateMany({ where: { userId }, data: { isDefault: false } }),
    prisma.savedPaymentMethod.update({ where: { id }, data: { isDefault: true } }),
  ]);
  return { success: true as const };
}

export async function deleteSavedPaymentMethod(userId: string, id: string) {
  const method = await prisma.savedPaymentMethod.findFirst({ where: { id, userId } });
  if (!method) return { success: false as const, error: "Payment method not found" };

  try {
    await stripe.paymentMethods.detach(method.stripePaymentMethodId);
  } catch {
    // Already detached on Stripe's side (e.g. removed from the Stripe
    // dashboard) — still proceed to remove our local record so the two
    // don't drift out of sync.
  }

  await prisma.savedPaymentMethod.delete({ where: { id } });

  if (method.isDefault) {
    const next = await prisma.savedPaymentMethod.findFirst({ where: { userId }, orderBy: { createdAt: "asc" } });
    if (next) await prisma.savedPaymentMethod.update({ where: { id: next.id }, data: { isDefault: true } });
  }

  return { success: true as const };
}
