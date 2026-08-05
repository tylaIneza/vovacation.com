import type { Metadata } from "next";
import {
  AuthShell,
  type AuthShellHighlight,
  type AuthShellSwitch,
} from "@/features/auth/components/auth-shell";
import { PartnerRegisterForm } from "@/features/auth/components/partner-register-form";
import { getCountries } from "@/services/country.service";

export const metadata: Metadata = { title: "Register your property" };

const HIGHLIGHTS: AuthShellHighlight[] = [
  { icon: "Globe2", text: "Reach travelers worldwide" },
  { icon: "Building2", text: "Manage everything from one dashboard" },
  { icon: "ShieldCheck", text: "Verified listings guests trust" },
];

const SWITCH_TO_TRAVELER = {
  href: "/register",
  icon: "UserRound",
  prompt: "Looking to book a stay instead?",
  action: "Create a traveler account",
} satisfies AuthShellSwitch;

export default async function PartnerRegisterPage() {
  const countries = await getCountries();
  return (
    <AuthShell
      headline="Grow your business with VOVACATION."
      subtitle="Join our global partner network and start welcoming guests to your property."
      highlights={HIGHLIGHTS}
      switchTo={SWITCH_TO_TRAVELER}
    >
      <PartnerRegisterForm countries={countries} />
    </AuthShell>
  );
}
