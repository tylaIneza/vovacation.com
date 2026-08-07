"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  LayoutDashboard,
  Building2,
  CalendarCheck,
  Users,
  ShieldCheck,
  Star,
  MapPinned,
  Tag,
  Ticket,
  Compass,
  BarChart3,
  ScrollText,
  Banknote,
  ArrowLeftRight,
  ShieldAlert,
  ShieldBan,
  Database,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  superAdminOnly?: boolean;
  countKey?: "pendingProperties" | "pendingBookings" | "pendingReviews";
}

interface NavGroup {
  label: string | null;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  { label: null, items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true }] },
  {
    label: "Marketplace",
    items: [
      { href: "/admin/properties", label: "Properties", icon: Building2, countKey: "pendingProperties" },
      { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck, countKey: "pendingBookings" },
      { href: "/admin/reviews", label: "Reviews", icon: Star, countKey: "pendingReviews" },
    ],
  },
  {
    label: "People",
    items: [
      { href: "/admin/users", label: "Users", icon: Users },
      { href: "/admin/admins", label: "Admins", icon: ShieldCheck, superAdminOnly: true },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/admin/destinations", label: "Destinations", icon: MapPinned },
      { href: "/admin/deals", label: "Deals", icon: Tag },
      { href: "/admin/coupons", label: "Discount codes", icon: Ticket },
      { href: "/admin/experiences", label: "Experiences", icon: Compass },
    ],
  },
  {
    label: "Payments",
    items: [
      { href: "/admin/refunds", label: "Refunds", icon: Banknote },
      { href: "/admin/reconciliation", label: "Reconciliation", icon: ArrowLeftRight },
    ],
  },
  {
    label: "Trust & Safety",
    items: [
      { href: "/admin/fraud", label: "Fraud monitoring", icon: ShieldAlert },
      { href: "/admin/rate-limits", label: "Rate limit activity", icon: ShieldBan },
    ],
  },
  {
    label: "Insights",
    items: [
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/admin/audit-logs", label: "Audit Logs", icon: ScrollText },
      { href: "/admin/cache", label: "Cache metrics", icon: Database },
    ],
  },
];

export function AdminNav({
  counts,
}: {
  counts?: { pendingProperties: number; pendingBookings: number; pendingReviews: number };
}) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";

  return (
    <nav aria-label="Admin navigation" className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-4 lg:overflow-visible">
      {NAV_GROUPS.map((group, groupIndex) => {
        const items = group.items.filter((item) => !item.superAdminOnly || isSuperAdmin);
        if (items.length === 0) return null;
        return (
          <div key={group.label ?? `group-${groupIndex}`} className="flex shrink-0 gap-1 lg:flex-col lg:gap-0.5">
            {group.label ? (
              <p className="hidden px-3 pb-1 text-[11px] font-semibold tracking-wider text-white/35 uppercase lg:block">
                {group.label}
              </p>
            ) : null}
            {items.map((item) => {
              const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
              const count = item.countKey ? counts?.[item.countKey] : undefined;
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
                  {count ? (
                    <span className="ml-auto rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-foreground">
                      {count}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}
