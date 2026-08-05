import {
  AuthShell,
  type AuthShellHighlight,
  type AuthShellSwitch,
} from "@/features/auth/components/auth-shell";

const HIGHLIGHTS: AuthShellHighlight[] = [
  { icon: "BadgeCheck", text: "Verified stays, no surprises" },
  { icon: "ShieldCheck", text: "Secure payments, every time" },
  { icon: "HeadphonesIcon", text: "24/7 support on every trip" },
];

const SWITCH_TO_PARTNER = {
  href: "/partner/register",
  icon: "Building2",
  prompt: "Want to list your property instead?",
  action: "Become a partner",
} satisfies AuthShellSwitch;

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthShell
      headline="Your journey starts here."
      subtitle="Join thousands of travelers booking unique hotels, resorts, apartments, and homes worldwide with confidence."
      highlights={HIGHLIGHTS}
      switchTo={SWITCH_TO_PARTNER}
    >
      {children}
    </AuthShell>
  );
}
