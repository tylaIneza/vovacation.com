"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { toast } from "sonner";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSetupIntentAction, confirmSavedPaymentMethodAction } from "@/actions/payment-method.actions";

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;

function CardSetupForm({ onDone }: { onDone: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;
    setSubmitting(true);

    const { error, setupIntent } = await stripe.confirmSetup({ elements, redirect: "if_required" });
    if (error) {
      toast.error(error.message ?? "Couldn't save card");
      setSubmitting(false);
      return;
    }
    if (!setupIntent) {
      setSubmitting(false);
      return;
    }

    const result = await confirmSavedPaymentMethodAction(setupIntent.id);
    setSubmitting(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Card saved");
    router.refresh();
    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-border p-4">
      <PaymentElement />
      <div className="flex gap-2">
        <Button type="submit" disabled={!stripe || submitting} className="gap-2">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {submitting ? "Saving…" : "Save card"}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone} disabled={submitting}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function AddPaymentMethodForm() {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function start() {
    setLoading(true);
    const result = await createSetupIntentAction();
    setLoading(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    setClientSecret(result.clientSecret);
  }

  if (!stripePromise) {
    return <p className="text-sm text-muted-foreground">Card setup isn&apos;t configured yet.</p>;
  }

  if (!clientSecret) {
    return (
      <Button variant="outline" className="gap-2" onClick={start} disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        Add a card
      </Button>
    );
  }

  return (
    <Elements stripe={stripePromise} options={{ clientSecret, appearance: { theme: "stripe" } }}>
      <CardSetupForm onDone={() => setClientSecret(null)} />
    </Elements>
  );
}
