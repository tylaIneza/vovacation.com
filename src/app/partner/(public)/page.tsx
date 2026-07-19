import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Globe2, ShieldCheck } from "lucide-react";
import { auth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "List your property" };

const PERKS = [
  {
    icon: Globe2,
    title: "Reach travelers worldwide",
    description: "Get discovered by guests searching VOVACATION for stays in your city.",
  },
  {
    icon: ShieldCheck,
    title: "Verified, reviewed listings",
    description: "Every property is reviewed by our team before it goes live, building guest trust.",
  },
  {
    icon: Building2,
    title: "Manage everything in one place",
    description: "Rooms, pricing, availability, and bookings — all from your partner dashboard.",
  },
];

export default async function PartnerLandingPage() {
  const session = await auth();
  const isPartner = session?.user?.role === "HOTEL_OWNER";

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">
        List your property on VOVACATION
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
        Join our accommodation partner program and start welcoming guests from around the world.
      </p>

      <div className="mt-8 flex justify-center gap-3">
        {isPartner ? (
          <Button asChild size="lg">
            <Link href="/partner/dashboard">Go to your dashboard</Link>
          </Button>
        ) : (
          <Button asChild size="lg">
            <Link href="/partner/register">Register your property</Link>
          </Button>
        )}
      </div>

      <div className="mt-16 grid gap-8 sm:grid-cols-3">
        {PERKS.map((perk) => (
          <div key={perk.title} className="text-left">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-50 text-primary">
              <perk.icon className="h-5 w-5" />
            </div>
            <h2 className="mt-3 font-display text-base font-bold">{perk.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{perk.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
