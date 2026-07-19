import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const role = req.auth?.user?.role;
  const isAdminRole = role === "ADMIN" || role === "SUPER_ADMIN";

  if (pathname.startsWith("/admin") && !isAdminRole) {
    const loginUrl = new URL("/login", req.nextUrl);
    if (!req.auth) loginUrl.searchParams.set("callbackUrl", pathname + req.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  // Defense in depth on top of the server-action checks: an authenticated
  // but non-super-admin ADMIN is redirected back to the dashboard, not
  // /login — they're signed in, just not authorized for this section.
  if (pathname.startsWith("/admin/admins") && role !== "SUPER_ADMIN") {
    return NextResponse.redirect(new URL("/admin?forbidden=1", req.nextUrl));
  }

  // Only the dashboard/onboarding sub-routes require a partner account —
  // /partner and /partner/register are public marketing + signup pages.
  const isPartnerProtectedRoute =
    pathname.startsWith("/partner/dashboard") || pathname.startsWith("/partner/onboarding");

  if (isPartnerProtectedRoute && role !== "HOTEL_OWNER" && !isAdminRole) {
    const loginUrl = new URL("/login", req.nextUrl);
    if (!req.auth) loginUrl.searchParams.set("callbackUrl", pathname + req.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  const requiresSignIn =
    pathname.startsWith("/dashboard") || pathname.startsWith("/checkout") || pathname.startsWith("/booking");

  if (requiresSignIn && !req.auth) {
    const loginUrl = new URL("/login", req.nextUrl);
    loginUrl.searchParams.set("callbackUrl", pathname + req.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }
});

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/partner/:path*", "/checkout/:path*", "/booking/:path*"],
};
