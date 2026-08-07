"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { toast } from "sonner";
import { Loader2, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { purchaseGiftCard } from "@/actions/gift-card.actions";
import { GIFT_CARD_DENOMINATIONS } from "@/lib/gift-cards";
import { formatCurrency } from "@/utils/currency";

interface FormValues {
  amount: number;
  recipientEmail: string;
  recipientName: string;
  message: string;
}

export function GiftCardPurchaseForm({ isSignedIn }: { isSignedIn: boolean }) {
  const [submitting, setSubmitting] = useState(false);
  const { control, register, handleSubmit, watch } = useForm<FormValues>({
    defaultValues: { amount: GIFT_CARD_DENOMINATIONS[1], recipientEmail: "", recipientName: "", message: "" },
  });
  const amount = watch("amount");
  const isGift = watch("recipientEmail").trim().length > 0;

  async function onSubmit(values: FormValues) {
    if (!isSignedIn) {
      toast.error("Sign in to purchase a gift card");
      return;
    }
    setSubmitting(true);
    const result = await purchaseGiftCard({
      amount: values.amount,
      currency: "USD",
      recipientEmail: values.recipientEmail || undefined,
      recipientName: values.recipientName || undefined,
      message: values.message || undefined,
    });
    if (!result.success || !result.url) {
      setSubmitting(false);
      toast.error(result.error ?? "Something went wrong. Please try again.");
      return;
    }
    window.location.assign(result.url);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 rounded-xl border border-border p-6">
      <div>
        <Label>Amount</Label>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <div className="mt-2 grid grid-cols-4 gap-2">
              {GIFT_CARD_DENOMINATIONS.map((denomination) => (
                <button
                  key={denomination}
                  type="button"
                  onClick={() => field.onChange(denomination)}
                  className={cn(
                    "rounded-lg border py-3 text-sm font-semibold transition-colors",
                    field.value === denomination
                      ? "border-primary bg-primary-50 text-primary-700"
                      : "border-border hover:border-primary-200",
                  )}
                >
                  {formatCurrency(denomination, "USD")}
                </button>
              ))}
            </div>
          )}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="recipientEmail">Recipient email (optional)</Label>
        <Input id="recipientEmail" type="email" placeholder="Leave blank to buy for yourself" {...register("recipientEmail")} />
      </div>

      {isGift ? (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="recipientName">Recipient name</Label>
            <Input id="recipientName" {...register("recipientName")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="message">Personal message (optional)</Label>
            <Textarea id="message" rows={3} {...register("message")} />
          </div>
        </>
      ) : null}

      <Button type="submit" size="lg" className="w-full gap-2" disabled={submitting}>
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Gift className="h-4 w-4" />}
        {submitting ? "Redirecting to payment…" : `Buy ${formatCurrency(amount, "USD")} gift card`}
      </Button>
      <p className="text-center text-xs text-muted-foreground">No expiration. Redeemable on any stay or experience.</p>
    </form>
  );
}
