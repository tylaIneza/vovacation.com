import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserSavedPaymentMethods } from "@/services/saved-payment-method.service";
import { SavedPaymentMethodsList } from "@/features/payment-methods/components/saved-payment-methods-list";
import { AddPaymentMethodForm } from "@/features/payment-methods/components/add-payment-method-form";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = { title: "Payment methods", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PaymentMethodsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard/payment-methods");

  const methods = await getUserSavedPaymentMethods(session.user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Payment methods</h1>
        <p className="text-sm text-muted-foreground">Save a card for faster checkout next time.</p>
      </div>

      <SavedPaymentMethodsList methods={methods} />

      <Separator />

      <AddPaymentMethodForm />
    </div>
  );
}
