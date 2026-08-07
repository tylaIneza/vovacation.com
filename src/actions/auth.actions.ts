"use server";

import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { createAndSendVerificationEmail, consumeVerificationToken } from "@/lib/email-verification";
import { EmailService } from "@/lib/email/email-service";
import { isRateLimited, recordAttempt } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";
import { captureEvent } from "@/lib/analytics/posthog-server";
import { generateReferralCode, findReferrerByCode } from "@/services/referral.service";
import {
  registerSchema,
  partnerRegisterSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  type RegisterInput,
  type PartnerRegisterInput,
  type ForgotPasswordInput,
  type ResetPasswordInput,
} from "@/features/auth/schemas";

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

// Same fixed-window shape as login-rate-limit.ts (5 attempts / 15 minutes),
// keyed per-email rather than per-IP — consistent with how login lockout
// already works here, and enough to stop a single target address from being
// spammed with registration/reset/verification emails.
const AUTH_ACTION_MAX_ATTEMPTS = 5;
const AUTH_ACTION_WINDOW_SECONDS = 15 * 60;

async function assertNotRateLimited(scope: string, email: string): Promise<{ limited: true; error: string } | { limited: false }> {
  const key = `auth-action:${scope}:${email.toLowerCase()}`;
  if (await isRateLimited(key, AUTH_ACTION_MAX_ATTEMPTS)) {
    return { limited: true, error: "Too many requests. Please try again in a few minutes." };
  }
  await recordAttempt(key, AUTH_ACTION_WINDOW_SECONDS);
  return { limited: false };
}

// Public registration must never let the client choose a role. Both actions
// below ignore any "role" field the client might send and hardcode the one
// role each public flow is allowed to create — ADMIN/SUPER_ADMIN can only be
// created through the Super Admin admin-management actions.
export async function registerUser(input: RegisterInput) {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const limit = await assertNotRateLimited("register", parsed.data.email);
  if (limit.limited) return { success: false as const, error: limit.error };

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    return { success: false as const, error: "An account with this email already exists" };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  // A typo'd/stale referral code just means no referrer — it never blocks
  // registration (see findReferrerByCode's own doc comment).
  const referrer = parsed.data.referralCode ? await findReferrerByCode(parsed.data.referralCode) : null;

  const user = await prisma.user.create({
    data: {
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      email: parsed.data.email,
      passwordHash,
      phone: parsed.data.phone || null,
      countryId: parsed.data.countryId,
      termsAcceptedAt: new Date(),
      role: "CUSTOMER",
      referralCode: generateReferralCode(),
      referredById: referrer?.id,
    },
  });

  logger.info("auth.registered", { userId: user.id, role: "CUSTOMER", referred: Boolean(referrer) });
  captureEvent(user.id, "user_registered", { role: "CUSTOMER", referred: Boolean(referrer) });
  await createAndSendVerificationEmail(parsed.data.email);

  return { success: true as const };
}

export async function registerPartner(input: PartnerRegisterInput) {
  const parsed = partnerRegisterSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const limit = await assertNotRateLimited("register", parsed.data.email);
  if (limit.limited) return { success: false as const, error: limit.error };

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    return { success: false as const, error: "An account with this email already exists" };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const user = await prisma.user.create({
    data: {
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      email: parsed.data.email,
      passwordHash,
      phone: parsed.data.phone,
      countryId: parsed.data.countryId,
      businessName: parsed.data.businessName || null,
      termsAcceptedAt: new Date(),
      role: "HOTEL_OWNER",
      referralCode: generateReferralCode(),
    },
  });

  logger.info("auth.registered", { userId: user.id, role: "HOTEL_OWNER" });
  // Also the start of the "partner onboarding" funnel (see
  // docs/Monitoring.md's Analytics section) — the rest of that funnel
  // (verification, first property submitted, first property approved) is
  // already covered indirectly via the recordAuditLog -> PostHog forward
  // in audit-log.ts, since property submission/approval both call
  // recordAuditLog.
  captureEvent(user.id, "partner_registered", {});
  await createAndSendVerificationEmail(parsed.data.email);

  return { success: true as const };
}

export async function verifyEmailToken(token: string) {
  return consumeVerificationToken(token);
}

export async function resendVerificationEmail(email: string) {
  // Rate-limit before the lookup, and always report success either way, so
  // this action can't be used to either spam an inbox or leak which emails
  // are registered.
  const limit = await assertNotRateLimited("resend-verification", email);
  if (limit.limited) return { success: true as const };

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.emailVerified) return { success: true as const };
  await createAndSendVerificationEmail(email);
  return { success: true as const };
}

export async function requestPasswordReset(input: ForgotPasswordInput) {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  // Always report success so we don't leak which emails are registered —
  // rate-limit silently too, for the same reason.
  const limit = await assertNotRateLimited("password-reset", parsed.data.email);
  if (limit.limited) return { success: true as const };

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user) return { success: true as const };

  const token = randomUUID();
  await prisma.verificationToken.create({
    data: {
      identifier: user.email,
      token,
      expires: new Date(Date.now() + RESET_TOKEN_TTL_MS),
    },
  });

  logger.info("auth.password_reset_requested", { userId: user.id });

  const origin = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  await EmailService.sendPasswordReset(user.email, `${origin}/reset-password?token=${token}`);

  return { success: true as const };
}

export async function resetPassword(input: ResetPasswordInput) {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const verificationToken = await prisma.verificationToken.findFirst({
    where: { token: parsed.data.token },
  });

  if (!verificationToken || verificationToken.expires < new Date()) {
    return { success: false as const, error: "This reset link is invalid or has expired" };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await prisma.user.update({
    where: { email: verificationToken.identifier },
    data: { passwordHash },
  });

  await prisma.verificationToken.delete({
    where: {
      identifier_token: {
        identifier: verificationToken.identifier,
        token: verificationToken.token,
      },
    },
  });

  return { success: true as const };
}
