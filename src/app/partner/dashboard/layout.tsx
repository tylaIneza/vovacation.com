import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PartnerNav } from "@/components/partner/partner-nav";
import { getMyNavCounts } from "@/services/partner/property.service";

export default async function PartnerDashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user || (role !== "HOTEL_OWNER" && role !== "ADMIN" && role !== "SUPER_ADMIN")) {
    redirect("/login?callbackUrl=/partner/dashboard");
  }

  const { needsAttention } = await getMyNavCounts(session.user.id);

  return (
    <DashboardShell
      homeHref="/partner/dashboard"
      roleLabel="Partner"
      nav={<PartnerNav needsAttention={needsAttention} />}
      user={{
        name: session.user.name ?? "Partner",
        email: session.user.email ?? "",
        role: session.user.role,
      }}
    >
      {children}
    </DashboardShell>
  );
}
