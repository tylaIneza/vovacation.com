"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Building2, CalendarCheck, ShieldCheck, BarChart3, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  showAttention?: boolean;
}

// A shared, explicit NavItem type (rather than `as const`, which gave each
// entry its own distinct literal shape) so every item has the same
// optional `exact`/`showAttention` fields — accessing item.exact below
// otherwise fails to typecheck for the entries that never set it.
const NAV_ITEMS: NavItem[] = [
  { href: "/partner/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/partner/dashboard/properties", label: "My Properties", icon: Building2, showAttention: true },
  { href: "/partner/dashboard/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/partner/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/partner/dashboard/verification", label: "Verification", icon: ShieldCheck },
];

export function PartnerNav({ needsAttention = 0 }: { needsAttention?: number }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Partner navigation" className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-0.5 lg:overflow-visible">
      {NAV_ITEMS.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        const count = item.showAttention ? needsAttention : 0;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white/60",
              active ? "bg-white/10 text-white" : "text-white/55 hover:bg-white/[0.06] hover:text-white",
            )}
          >
            <item.icon className={cn("h-4 w-4", active && "text-primary-300")} />
            {item.label}
            {count > 0 ? (
              <span className="ml-auto rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-foreground">
                {count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
