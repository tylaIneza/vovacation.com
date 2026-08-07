import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { validateEnv } from "./env";

const REQUIRED_KEYS = ["DATABASE_URL", "NEXTAUTH_SECRET"] as const;
const PRODUCTION_ONLY_KEYS = [
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "CRON_SECRET",
] as const;

const ALL_KEYS = [...REQUIRED_KEYS, ...PRODUCTION_ONLY_KEYS, "NODE_ENV"] as const;
const originalValues = new Map<string, string | undefined>();

beforeEach(() => {
  for (const key of ALL_KEYS) originalValues.set(key, process.env[key]);
});

afterEach(() => {
  for (const [key, value] of originalValues) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function setEnv(overrides: Record<string, string | undefined>) {
  for (const key of ALL_KEYS) delete process.env[key];
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) process.env[key] = value;
  }
}

describe("validateEnv", () => {
  it("passes in development with only the always-required vars set — matches this project's own .env", () => {
    setEnv({
      NODE_ENV: "development",
      DATABASE_URL: "mysql://user:pass@localhost:3306/db",
      NEXTAUTH_SECRET: "dev-secret",
      // Stripe/Cloudinary deliberately left unset here.
    });
    expect(() => validateEnv()).not.toThrow();
  });

  it("throws in development when DATABASE_URL or NEXTAUTH_SECRET is missing", () => {
    setEnv({ NODE_ENV: "development", NEXTAUTH_SECRET: "dev-secret" });
    expect(() => validateEnv()).toThrow(/DATABASE_URL/);
  });

  it("does not require Stripe/Cloudinary outside production", () => {
    setEnv({ NODE_ENV: "test", DATABASE_URL: "mysql://x", NEXTAUTH_SECRET: "s" });
    expect(() => validateEnv()).not.toThrow();
  });

  it("requires Stripe and Cloudinary vars in production", () => {
    setEnv({ NODE_ENV: "production", DATABASE_URL: "mysql://x", NEXTAUTH_SECRET: "s" });
    expect(() => validateEnv()).toThrow(/STRIPE_SECRET_KEY/);
  });

  it("passes in production when every var is set", () => {
    setEnv({
      NODE_ENV: "production",
      DATABASE_URL: "mysql://x",
      NEXTAUTH_SECRET: "s",
      STRIPE_SECRET_KEY: "sk_live_x",
      STRIPE_WEBHOOK_SECRET: "whsec_x",
      NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "pk_live_x",
      CLOUDINARY_CLOUD_NAME: "cloud",
      CLOUDINARY_API_KEY: "key",
      CLOUDINARY_API_SECRET: "secret",
      CRON_SECRET: "cron-secret",
    });
    expect(() => validateEnv()).not.toThrow();
  });

  it("lists every missing variable in one error, not just the first", () => {
    setEnv({ NODE_ENV: "production", DATABASE_URL: "mysql://x", NEXTAUTH_SECRET: "s" });
    try {
      validateEnv();
      expect.unreachable("expected validateEnv to throw");
    } catch (error) {
      const message = (error as Error).message;
      for (const key of PRODUCTION_ONLY_KEYS) expect(message).toContain(key);
    }
  });
});
