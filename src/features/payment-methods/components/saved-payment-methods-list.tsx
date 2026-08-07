"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CreditCard, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { setDefaultPaymentMethodAction, deleteSavedPaymentMethodAction } from "@/actions/payment-method.actions";
import type { SavedPaymentMethod } from "@prisma/client";

const BRAND_LABEL: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  diners: "Diners Club",
  jcb: "JCB",
  unionpay: "UnionPay",
};

export function SavedPaymentMethodsList({ methods }: { methods: SavedPaymentMethod[] }) {
  const [isPending, startTransition] = useTransition();
  const [pendingId, setPendingId] = useState<string | null>(null);

  function handleSetDefault(id: string) {
    setPendingId(id);
    startTransition(async () => {
      const result = await setDefaultPaymentMethodAction(id);
      setPendingId(null);
      if (!result.success) toast.error(result.error);
    });
  }

  function handleDelete(id: string) {
    setPendingId(id);
    startTransition(async () => {
      const result = await deleteSavedPaymentMethodAction(id);
      setPendingId(null);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Card removed");
    });
  }

  if (methods.length === 0) {
    return <p className="text-sm text-muted-foreground">No saved cards yet.</p>;
  }

  return (
    <div className="space-y-3">
      {methods.map((method) => (
        <div key={method.id} className="flex items-center justify-between rounded-lg border border-border p-3">
          <div className="flex items-center gap-3">
            <CreditCard className="h-5 w-5 shrink-0 text-muted-foreground" />
            <div>
              <p className="flex items-center gap-2 text-sm font-medium">
                {BRAND_LABEL[method.brand] ?? method.brand} •••• {method.last4}
                {method.isDefault ? <Badge variant="outline">Default</Badge> : null}
              </p>
              <p className="text-xs text-muted-foreground">
                Expires {String(method.expMonth).padStart(2, "0")}/{method.expYear}
              </p>
            </div>
          </div>
          <div className="flex gap-1">
            {!method.isDefault ? (
              <Button
                variant="ghost"
                size="sm"
                className="gap-1"
                disabled={isPending && pendingId === method.id}
                onClick={() => handleSetDefault(method.id)}
              >
                <Star className="h-3.5 w-3.5" />
                Make default
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 text-destructive hover:text-destructive"
              disabled={isPending && pendingId === method.id}
              onClick={() => handleDelete(method.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
