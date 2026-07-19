import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { LogoIcon } from "@/components/brand/logo-icon";
import { PartnerNav } from "@/components/partner/partner-nav";

export default async function PartnerDashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user || (role !== "HOTEL_OWNER" && role !== "ADMIN" && role !== "SUPER_ADMIN")) {
    redirect("/login?callbackUrl=/partner/dashboard");
  }

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 shrink-0 bg-ink p-4 lg:block" style={{ backgroundColor: "#0f1b2b" }}>
        <Link href="/partner/dashboard" className="flex items-center gap-2 px-2 py-2">
          <LogoIcon className="h-7 w-7" />
          <span className="font-display text-sm font-bold text-white">Partner</span>
        </Link>
        <div className="mt-6">
          <PartnerNav />
        </div>
      </aside>

      <div className="flex-1 bg-background">
        <div className="border-b border-border bg-card px-4 py-3 lg:hidden">
          <PartnerNav />
        </div>
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
      </div>
    </div>
  );
}
