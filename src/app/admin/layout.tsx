import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminNav } from "@/components/admin/admin-nav";
import { getAdminNavCounts } from "@/services/admin/stats.service";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user || (role !== "ADMIN" && role !== "SUPER_ADMIN")) {
    redirect("/login?callbackUrl=/admin");
  }

  const counts = await getAdminNavCounts();

  return (
    <DashboardShell
      homeHref="/admin"
      roleLabel="Admin"
      nav={<AdminNav counts={counts} />}
      user={{
        name: session.user.name ?? "Admin",
        email: session.user.email ?? "",
        role: session.user.role,
      }}
    >
      {children}
    </DashboardShell>
  );
}
