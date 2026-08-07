"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, User } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { LanguageSelector } from "./language-selector";
import { CurrencySelector } from "./currency-selector";
import { useScrolled } from "@/hooks/use-scrolled";
import { useTranslations } from "@/hooks/use-translations";
import { cn } from "@/lib/utils";

export function Header() {
  const { data: session, status } = useSession();
  const scrolled = useScrolled();
  const t = useTranslations();
  const pathname = usePathname();

  const navItems = [
    { label: t.nav.stays, href: "/" },
    { label: t.nav.destinations, href: "/destinations" },
    { label: t.nav.deals, href: "/deals" },
    { label: t.nav.experiences, href: "/experiences" },
    { label: t.nav.about, href: "/about" },
  ];

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header
      className="sticky top-0 z-40 transition-shadow duration-300"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 55%), linear-gradient(112deg, #086a93 0%, #0091ca 30%, #00a1de 55%, #33b7ea 78%, #71ccf3 100%)",
        boxShadow: scrolled
          ? "0 6px 20px -4px rgba(9, 30, 24, 0.28), inset 0 -1px 0 rgba(0,0,0,0.08)"
          : "0 1px 0 rgba(0,0,0,0.06), inset 0 -1px 0 rgba(0,0,0,0.08)",
      }}
    >
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto] items-center px-4 sm:px-6 md:grid-cols-[1fr_auto_1fr] lg:px-8">
        <Link href="/" aria-label="VOVACATION home" className="shrink-0 justify-self-start">
          <Logo tone="light" />
        </Link>

        <nav className="hidden items-center justify-self-center gap-9 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "relative font-display text-[15px] font-bold tracking-wide text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] outline-none transition-colors hover:text-white focus-visible:text-white focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-700",
                "after:absolute after:inset-x-0 after:-bottom-1.5 after:h-0.5 after:rounded-full after:bg-white after:transition-opacity",
                isActive(item.href) ? "text-white after:opacity-100" : "after:opacity-0",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center justify-self-end gap-1">
          <div className="hidden items-center gap-1 sm:flex">
            <LanguageSelector transparent />
            <CurrencySelector transparent />
          </div>

          {status === "authenticated" ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Account menu"
                  className="ml-1 rounded-full border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                  <User className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <div className="px-2 py-1.5 text-sm font-medium">{session.user?.name}</div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/bookings">My bookings</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/wishlist">Wishlist</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/reviews">Reviews</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/notifications">Notifications</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/profile">Profile</Link>
                </DropdownMenuItem>
                {session.user?.role === "ADMIN" ? (
                  <DropdownMenuItem asChild>
                    <Link href="/admin">Admin panel</Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => signOut()}>{t.header.signOut}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="ml-1 hidden items-center gap-2 sm:flex">
              <Button
                variant="ghost"
                asChild
                className="font-bold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)] hover:bg-white/10 hover:text-white"
              >
                <Link href="/login">{t.header.signIn}</Link>
              </Button>
              <Button asChild className="bg-white font-bold text-primary-700 hover:bg-white/90">
                <Link href="/register">{t.header.register}</Link>
              </Button>
            </div>
          )}

          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Open menu"
                className="text-white hover:bg-white/10 hover:text-white md:hidden"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <div className="mt-8 flex flex-col gap-1">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={cn(
                      "rounded-md px-3 py-3 text-sm font-semibold transition-colors hover:bg-muted",
                      isActive(item.href) && "bg-primary-50 text-primary-700",
                    )}
                  >
                    {item.label}
                  </Link>
                ))}
                <Link href="/partner" className="rounded-md px-3 py-3 text-sm font-semibold hover:bg-muted">
                  {t.nav.listProperty}
                </Link>
                <div className="my-2 border-t border-border" />
                <div className="flex items-center gap-1 px-1">
                  <LanguageSelector />
                  <CurrencySelector />
                </div>
                <div className="my-2 border-t border-border" />
                {status === "authenticated" ? (
                  <button
                    onClick={() => signOut()}
                    className="rounded-md px-3 py-2 text-left text-sm font-medium hover:bg-muted"
                  >
                    {t.header.signOut}
                  </button>
                ) : (
                  <>
                    <Link href="/login" className="rounded-md px-3 py-3 text-sm font-semibold hover:bg-muted">
                      {t.header.signIn}
                    </Link>
                    <Link href="/register" className="rounded-md px-3 py-3 text-sm font-semibold hover:bg-muted">
                      {t.header.register}
                    </Link>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
