"use server";

import { auth } from "@/lib/auth";
import { stripe } from "@/lib/stripe";
import { lookupAndValidateGiftCard, GIFT_CARD_DENOMINATIONS } from "@/services/gift-card.service";
import { z } from "zod";

/** Customer-facing preview at checkout — see createBooking()/createExperienceBooking() for the authoritative re-check before payment. */
export async function applyGiftCardCode(code: string, currency: string) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };
  if (!code.trim()) return { success: false as const, error: "Enter a gift card code" };

  return lookupAndValidateGiftCard(code, currency);
}

const purchaseGiftCardSchema = z.object({
  amount: z.number().refine((v) => (GIFT_CARD_DENOMINATIONS as readonly number[]).includes(v), "Invalid amount"),
  currency: z.string().default("USD"),
  recipientEmail: z.string().email().optional().or(z.literal("")),
  recipientName: z.string().max(100).optional(),
  message: z.string().max(500).optional(),
});
export type PurchaseGiftCardInput = z.infer<typeof purchaseGiftCardSchema>;

/**
 * Unlike a stay/experience booking, a gift card purchase has nothing to
 * reserve — there's no availability to hold, so (unlike createBooking) this
 * doesn't create any DB row before Stripe confirms payment. The GiftCard
 * itself is only created by the webhook on checkout.session.completed (see
 * app/api/webhooks/stripe/route.ts), from the details carried in Stripe's
 * own metadata — so an abandoned checkout just leaves no trace, rather than
 * an orphaned PENDING row the way a real Booking would.
 */
export async function purchaseGiftCard(input: PurchaseGiftCardInput) {
  const session = await auth();
  if (!session?.user?.email) {
    return { success: false as const, error: "Sign in to purchase a gift card" };
  }

  const parsed = purchaseGiftCardSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const data = parsed.data;
  const origin = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

  try {
    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: session.user.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: data.currency.toLowerCase(),
            unit_amount: Math.round(data.amount * 100),
            product_data: {
              name: `${data.currency} ${data.amount} gift card`,
              description: data.recipientName ? `For ${data.recipientName}` : "For your own account",
            },
          },
        },
      ],
      metadata: {
        bookingType: "gift_card",
        purchaserId: session.user.id,
        amount: String(data.amount),
        currency: data.currency,
        recipientEmail: data.recipientEmail || "",
        recipientName: data.recipientName || "",
        message: data.message || "",
      },
      success_url: `${origin}/dashboard/wallet?purchased=1`,
      cancel_url: `${origin}/gift-cards`,
    });

    return { success: true as const, url: checkoutSession.url };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Payment setup failed";
    return { success: false as const, error: message };
  }
}
