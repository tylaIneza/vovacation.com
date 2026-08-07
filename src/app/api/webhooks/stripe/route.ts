import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { confirmBookingPayment } from "@/services/booking.service";
import { confirmExperienceBookingPayment } from "@/services/experience.service";
import { confirmGiftCardPurchase } from "@/services/gift-card.service";
import { logger } from "@/lib/logger";
import { recordWebhookRejection } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 501 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const body = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid signature";
    logger.warn("webhook.stripe.invalid_signature", { error: message });
    const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip");
    await recordWebhookRejection("stripe", ipAddress);
    return NextResponse.json({ error: message }, { status: 400 });
  }

  logger.info("webhook.stripe.received", { eventType: event.type, eventId: event.id });

  switch (event.type) {
    case "checkout.session.completed": {
      const checkoutSession = event.data.object as Stripe.Checkout.Session;
      if (checkoutSession.payment_status !== "paid") break;

      const paymentIntentId =
        typeof checkoutSession.payment_intent === "string"
          ? checkoutSession.payment_intent
          : (checkoutSession.payment_intent?.id ?? checkoutSession.id);

      if (checkoutSession.metadata?.bookingType === "experience") {
        const experienceBookingId = checkoutSession.metadata?.experienceBookingId;
        if (experienceBookingId) await confirmExperienceBookingPayment(experienceBookingId, paymentIntentId);
        break;
      }

      if (checkoutSession.metadata?.bookingType === "gift_card") {
        const meta = checkoutSession.metadata;
        const purchaser = await prisma.user.findUnique({
          where: { id: meta.purchaserId },
          select: { firstName: true, lastName: true, email: true },
        });
        if (purchaser) {
          await confirmGiftCardPurchase({
            purchaserId: meta.purchaserId,
            purchaserName: `${purchaser.firstName} ${purchaser.lastName}`.trim(),
            purchaserEmail: purchaser.email,
            amount: Number(meta.amount),
            currency: meta.currency,
            recipientEmail: meta.recipientEmail || undefined,
            recipientName: meta.recipientName || undefined,
            message: meta.message || undefined,
          });
        }
        break;
      }

      const bookingId = checkoutSession.metadata?.bookingId;
      if (bookingId) await confirmBookingPayment(bookingId, paymentIntentId);
      break;
    }
    default:
      break;
  }

  return NextResponse.json({ received: true });
}
