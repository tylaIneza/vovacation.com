import Stripe from "stripe";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

/**
 * Lazily-constructed Stripe client. Throws only when a caller actually needs
 * it, so the app still boots/builds without Stripe credentials configured.
 */
export const stripe = stripeSecretKey
  ? new Stripe(stripeSecretKey, { apiVersion: "2026-06-24.dahlia" })
  : (new Proxy(
      {},
      {
        get() {
          throw new Error(
            "STRIPE_SECRET_KEY is not set. Add it to your .env to enable payments.",
          );
        },
      },
    ) as Stripe);
