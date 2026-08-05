import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { getExperienceForCheckout, getExperienceAvailabilitySlot } from "@/services/experience.service";
import { ExperienceCheckoutForm } from "@/features/experiences/components/experience-checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

interface ExperienceCheckoutPageProps {
  searchParams: Promise<{
    experienceId?: string;
    availabilityId?: string;
    participants?: string;
    slug?: string;
  }>;
}

export default async function ExperienceCheckoutPage({ searchParams }: ExperienceCheckoutPageProps) {
  const params = await searchParams;
  const session = await auth();

  if (!session?.user) {
    const query = new URLSearchParams(
      Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1])),
    ).toString();
    redirect(`/login?callbackUrl=${encodeURIComponent(`/experiences/checkout?${query}`)}`);
  }

  if (!params.experienceId || !params.availabilityId) {
    redirect("/experiences");
  }

  const [experience, slot] = await Promise.all([
    getExperienceForCheckout(params.experienceId),
    getExperienceAvailabilitySlot(params.availabilityId),
  ]);
  if (!experience || !slot || slot.experienceId !== experience.id) notFound();

  const participants = Math.max(1, Number(params.participants) || 1);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-2xl font-bold">Complete your booking</h1>
      <div className="mt-6">
        <ExperienceCheckoutForm
          experience={{
            id: experience.id,
            title: experience.title,
            slug: experience.slug,
            pricePerPerson: experience.pricePerPerson.toNumber(),
            currency: experience.currency,
            image: experience.images[0]?.url ?? experience.image,
          }}
          availabilityId={slot.id}
          date={slot.date.toISOString()}
          timeSlot={slot.timeSlot}
          participants={participants}
          guestName={`${session.user.name ?? ""}`.trim()}
          guestEmail={session.user.email ?? ""}
        />
      </div>
    </div>
  );
}
