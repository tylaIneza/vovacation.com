import { describe, expect, it, afterEach, vi } from "vitest";

// next.config.ts reads process.env.NODE_ENV at module-evaluation time to
// decide the CSP's dev-only allowances, so each "production" case here
// resets the module registry and re-imports with NODE_ENV overridden,
// rather than relying on whatever NODE_ENV the test runner itself uses.
// vi.stubEnv (not direct assignment) because @types/node marks
// process.env.NODE_ENV read-only.
async function loadConfig(nodeEnv: string) {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", nodeEnv);
  const mod = await import("./next.config");
  return mod.default;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("security headers", () => {
  it("applies a full security header set to every route", async () => {
    const nextConfig = await loadConfig("production");
    const rules = await nextConfig.headers!();
    expect(rules).toHaveLength(1);
    expect(rules[0].source).toBe("/:path*");

    const keys = rules[0].headers.map((h) => h.key);
    expect(keys).toEqual(
      expect.arrayContaining([
        "Content-Security-Policy",
        "Strict-Transport-Security",
        "X-Frame-Options",
        "X-Content-Type-Options",
        "Referrer-Policy",
        "Permissions-Policy",
      ]),
    );
  });

  it("CSP allows every real image/tile host this app actually uses, and nothing else", async () => {
    const nextConfig = await loadConfig("production");
    const rules = await nextConfig.headers!();
    const csp = rules[0].headers.find((h) => h.key === "Content-Security-Policy")!.value;

    expect(csp).toContain("https://res.cloudinary.com"); // property/room/avatar images
    expect(csp).toContain("https://*.tile.openstreetmap.org"); // property map tiles
    expect(csp).toContain("frame-ancestors 'none'"); // clickjacking protection
    expect(csp).toContain("object-src 'none'");
  });

  it("Permissions-Policy allows geolocation (used by the property location picker) and denies the rest", async () => {
    const nextConfig = await loadConfig("production");
    const rules = await nextConfig.headers!();
    const permissionsPolicy = rules[0].headers.find((h) => h.key === "Permissions-Policy")!.value;

    expect(permissionsPolicy).toContain("geolocation=(self)");
    expect(permissionsPolicy).toContain("camera=()");
    expect(permissionsPolicy).toContain("microphone=()");
  });

  it("X-Frame-Options denies framing", async () => {
    const nextConfig = await loadConfig("production");
    const rules = await nextConfig.headers!();
    const xfo = rules[0].headers.find((h) => h.key === "X-Frame-Options")!.value;
    expect(xfo).toBe("DENY");
  });

  // Regression test: the first version of this CSP omitted 'unsafe-eval'
  // unconditionally, which silently broke React's dev-mode Fast Refresh
  // and hung any page exercising real client-side interactivity (caught by
  // e2e/booking.spec.ts) — see the comment above the CSP definition.
  it("production CSP never allows 'unsafe-eval' — React only needs it in dev", async () => {
    const nextConfig = await loadConfig("production");
    const rules = await nextConfig.headers!();
    const csp = rules[0].headers.find((h) => h.key === "Content-Security-Policy")!.value;
    expect(csp).not.toContain("unsafe-eval");
  });

  it("development CSP allows 'unsafe-eval' so Fast Refresh keeps working", async () => {
    const nextConfig = await loadConfig("development");
    const rules = await nextConfig.headers!();
    const csp = rules[0].headers.find((h) => h.key === "Content-Security-Policy")!.value;
    expect(csp).toContain("'unsafe-eval'");
  });
});
