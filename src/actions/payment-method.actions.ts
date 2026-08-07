"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import {
  createSetupIntentForUser,
  saveConfirmedSetupIntent,
  setDefaultPaymentMethod,
  deleteSavedPaymentMethod,
} from "@/services/saved-payment-method.service";

export async function createSetupIntentAction() {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const { clientSecret } = await createSetupIntentForUser(session.user.id);
  if (!clientSecret) return { success: false as const, error: "Couldn't start card setup" };
  return { success: true as const, clientSecret };
}

export async function confirmSavedPaymentMethodAction(setupIntentId: string) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const result = await saveConfirmedSetupIntent(session.user.id, setupIntentId);
  if (result.success) revalidatePath("/dashboard/payment-methods");
  return result;
}

export async function setDefaultPaymentMethodAction(id: string) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const result = await setDefaultPaymentMethod(session.user.id, id);
  if (result.success) revalidatePath("/dashboard/payment-methods");
  return result;
}

export async function deleteSavedPaymentMethodAction(id: string) {
  const session = await auth();
  if (!session?.user) return { success: false as const, error: "Sign in required" };

  const result = await deleteSavedPaymentMethod(session.user.id, id);
  if (result.success) revalidatePath("/dashboard/payment-methods");
  return result;
}
