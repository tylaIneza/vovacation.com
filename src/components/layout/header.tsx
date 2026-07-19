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
import { siteConfig } from "@/config/site";
import { useScrolled } from "@/hooks/use-scrolled";
import { cn } from "@/lib/utils";

export function Header() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const scrolled = useScrolled();

  const hasHero = pathname === "/";
  const transparent = hasHero && !scrolled;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-colors duration-300",
        transparent
          ? "bg-transparent"
          : "border-b border-border/70 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80",
      )}
    >
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto] items-center px-4 sm:px-6 md:grid-cols-[1fr_auto_1fr] lg:px-8">
        <Link href="/" aria-label="VOVACATION home" className="shrink-0 justify-self-start">
          <Logo tone={transparent ? "light" : "dark"} />
        </Link>

        <nav className="hidden items-center justify-self-center gap-8 md:flex">
          {siteConfig.primaryNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "text-sm font-medium transition-colors",
                transparent
                  ? "text-white/90 hover:text-white"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center justify-self-end gap-1">
          <div className="hidden items-center gap-1 sm:flex">
            <LanguageSelector transparent={transparent} />
            <CurrencySelector transparent={transparent} />
          </div>

          {status === "authenticated" ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className={cn(
                    "ml-1 rounded-full",
                    transparent && "border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white",
                  )}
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
                <DropdownMenuItem onSelect={() => signOut()}>Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="ml-1 hidden items-center gap-2 sm:flex">
              <Button
                variant="ghost"
                asChild
                className={cn(transparent && "text-white hover:bg-white/10 hover:text-white")}
              >
                <Link href="/login">Sign in</Link>
              </Button>
              <Button
                asChild
                className={cn(transparent && "bg-white text-primary-700 hover:bg-white/90")}
              >
                <Link href="/register">Register</Link>
              </Button>
            </div>
          )}

          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={cn("md:hidden", transparent && "text-white hover:bg-white/10 hover:text-white")}
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <div className="mt-8 flex flex-col gap-1">
                {siteConfig.primaryNav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link href="/partner" className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted">
                  List your property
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
                    Sign out
                  </button>
                ) : (
                  <>
                    <Link href="/login" className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted">
                      Sign in
                    </Link>
                    <Link href="/register" className="rounded-md px-3 py-2 text-sm font-medium hover:bg-muted">
                      Register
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
