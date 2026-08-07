import type { Metadata } from "next";
import { redirect, notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRoomForCheckout } from "@/services/booking.service";
import { nightsBetween } from "@/utils/date";
import { CheckoutForm } from "@/features/booking/components/checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

interface CheckoutPageProps {
  searchParams: Promise<{
    roomId?: string;
    checkIn?: string;
    checkOut?: string;
    adults?: string;
    children?: string;
  }>;
}

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const params = await searchParams;
  const session = await auth();

  if (!session?.user) {
    const query = new URLSearchParams(
      Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1])),
    ).toString();
    redirect(`/login?callbackUrl=${encodeURIComponent(`/checkout?${query}`)}`);
  }

  if (!params.roomId || !params.checkIn || !params.checkOut) {
    redirect("/");
  }

  const [room, user] = await Promise.all([
    getRoomForCheckout(params.roomId),
    prisma.user.findUnique({ where: { id: session.user.id }, select: { loyaltyPointsBalance: true } }),
  ]);
  if (!room) notFound();

  const checkIn = new Date(params.checkIn);
  const checkOut = new Date(params.checkOut);
  const nights = nightsBetween(checkIn, checkOut);
  const adults = Number(params.adults) || 1;
  const childrenCount = Number(params.children) || 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-display text-2xl font-bold">Complete your booking</h1>
      <div className="mt-6">
        <CheckoutForm
          room={{
            id: room.id,
            name: room.name,
            pricePerNight: room.pricePerNight.toNumber(),
            currency: room.currency,
            image: room.images[0]?.url ?? room.property.images[0]?.url ?? null,
          }}
          property={{
            name: room.property.name,
            cityName: room.property.city.name,
            countryName: room.property.country.name,
          }}
          checkIn={params.checkIn}
          checkOut={params.checkOut}
          nights={nights}
          adults={adults}
          childrenCount={childrenCount}
          guestName={`${session.user.name ?? ""}`.trim()}
          guestEmail={session.user.email ?? ""}
          loyaltyBalance={user?.loyaltyPointsBalance ?? 0}
        />
      </div>
    </div>
  );
}
