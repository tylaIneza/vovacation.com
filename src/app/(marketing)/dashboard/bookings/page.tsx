import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserBookings } from "@/services/booking.service";
import { BookingHistory } from "@/features/dashboard/components/booking-history";

export const metadata: Metadata = { title: "My bookings", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function BookingsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard/bookings");

  const { upcoming, past, cancelled } = await getUserBookings(session.user.id);

  return <BookingHistory upcoming={upcoming} past={past} cancelled={cancelled} />;
}
