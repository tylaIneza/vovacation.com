import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

/**
 * Every response this proxy touches gets an `x-request-id` — generated
 * here (not deeper in the app) because this is the one place that runs
 * before every matched request, regardless of which page/action/route
 * eventually handles it. For the "continue" path, the id is also forwarded
 * as a *request* header (via NextResponse.next({request:{headers}})) so
 * downstream Server Components/Actions/Route Handlers can read it back out
 * via next/headers' headers() — see src/lib/request-context.ts's
 * getRequestId(), which is what recordAuditLog (src/lib/audit-log.ts) uses
 * to correlate an audit row with the request that produced it.
 *
 * Deliberately NOT broadened to match every route on the site (see
 * `config.matcher` below, unchanged from before this file's tracing
 * addition) — wrapping every request in `auth()`'s session decode, just to
 * attach a header, would add latency to the public marketing/search/
 * property pages this app specifically optimized for ISR/near-static
 * rendering in an earlier pass. Request correlation here is scoped to the
 * same auth-gated, business-critical routes (dashboard/admin/partner/
 * checkout/booking) this proxy already runs on for authorization — see
 * docs/Monitoring.md for this tradeoff stated explicitly.
 */
export default auth((req) => {
  const requestId = crypto.randomUUID();
  const { pathname } = req.nextUrl;
  const role = req.auth?.user?.role;
  const isAdminRole = role === "ADMIN" || role === "SUPER_ADMIN";

  function withRequestId(response: NextResponse) {
    response.headers.set("x-request-id", requestId);
    return response;
  }

  if (pathname.startsWith("/admin") && !isAdminRole) {
    const loginUrl = new URL("/login", req.nextUrl);
    if (!req.auth) loginUrl.searchParams.set("callbackUrl", pathname + req.nextUrl.search);
    return withRequestId(NextResponse.redirect(loginUrl));
  }

  // Defense in depth on top of the server-action checks: an authenticated
  // but non-super-admin ADMIN is redirected back to the dashboard, not
  // /login — they're signed in, just not authorized for this section.
  if (pathname.startsWith("/admin/admins") && role !== "SUPER_ADMIN") {
    return withRequestId(NextResponse.redirect(new URL("/admin?forbidden=1", req.nextUrl)));
  }

  // Only the dashboard/onboarding sub-routes require a partner account —
  // /partner and /partner/register are public marketing + signup pages.
  const isPartnerProtectedRoute =
    pathname.startsWith("/partner/dashboard") || pathname.startsWith("/partner/onboarding");

  if (isPartnerProtectedRoute && role !== "HOTEL_OWNER" && !isAdminRole) {
    const loginUrl = new URL("/login", req.nextUrl);
    if (!req.auth) loginUrl.searchParams.set("callbackUrl", pathname + req.nextUrl.search);
    return withRequestId(NextResponse.redirect(loginUrl));
  }

  const requiresSignIn =
    pathname.startsWith("/dashboard") || pathname.startsWith("/checkout") || pathname.startsWith("/booking");

  if (requiresSignIn && !req.auth) {
    const loginUrl = new URL("/login", req.nextUrl);
    loginUrl.searchParams.set("callbackUrl", pathname + req.nextUrl.search);
    return withRequestId(NextResponse.redirect(loginUrl));
  }

  const forwardedHeaders = new Headers(req.headers);
  forwardedHeaders.set("x-request-id", requestId);
  return withRequestId(NextResponse.next({ request: { headers: forwardedHeaders } }));
});

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/partner/:path*", "/checkout/:path*", "/booking/:path*"],
};
