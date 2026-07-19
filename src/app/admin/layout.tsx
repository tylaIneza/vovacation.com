import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { LogoIcon } from "@/components/brand/logo-icon";
import { AdminNav } from "@/components/admin/admin-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user || (role !== "ADMIN" && role !== "SUPER_ADMIN")) {
    redirect("/login?callbackUrl=/admin");
  }

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 shrink-0 bg-ink p-4 lg:block" style={{ backgroundColor: "#0f1b2b" }}>
        <Link href="/admin" className="flex items-center gap-2 px-2 py-2">
          <LogoIcon className="h-7 w-7" />
          <span className="font-display text-sm font-bold text-white">Admin</span>
        </Link>
        <div className="mt-6">
          <AdminNav />
        </div>
      </aside>

      <div className="flex-1 bg-background">
        <div className="border-b border-border bg-card px-4 py-3 lg:hidden">
          <AdminNav />
        </div>
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
      </div>
    </div>
  );
}
