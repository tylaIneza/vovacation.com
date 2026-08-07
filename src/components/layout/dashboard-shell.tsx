import type { ReactNode } from "react";
import Link from "next/link";
import { LogoIcon } from "@/components/brand/logo-icon";
import { DashboardUserMenu } from "./dashboard-user-menu";

interface DashboardShellProps {
  homeHref: string;
  roleLabel: string;
  nav: ReactNode;
  user: { name: string; email: string; role: string };
  children: ReactNode;
}

export function DashboardShell({ homeHref, roleLabel, nav, user, children }: DashboardShellProps) {
  return (
    <div className="flex min-h-screen bg-background">
      <aside
        className="hidden w-64 shrink-0 flex-col gap-6 p-4 lg:flex"
        style={{ backgroundColor: "#0c1526" }}
      >
        <Link href={homeHref} className="flex items-center gap-2.5 px-2 py-1.5">
          <LogoIcon className="h-7 w-7" />
          <span className="font-display text-sm font-bold text-white">
            vovacation
            <span className="ml-1.5 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white/70 uppercase">
              {roleLabel}
            </span>
          </span>
        </Link>
        <div className="flex-1 overflow-y-auto">{nav}</div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-card/80 px-4 py-3 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="lg:hidden">{nav}</div>
          <div className="hidden lg:block" />
          <DashboardUserMenu name={user.name} email={user.email} role={user.role} />
        </header>
        <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
