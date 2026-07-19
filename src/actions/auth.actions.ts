"use server";

import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { createAndSendVerificationEmail, consumeVerificationToken } from "@/lib/email-verification";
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

// Public registration must never let the client choose a role. Both actions
// below ignore any "role" field the client might send and hardcode the one
// role each public flow is allowed to create — ADMIN/SUPER_ADMIN can only be
// created through the Super Admin admin-management actions.
export async function registerUser(input: RegisterInput) {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    return { success: false as const, error: "An account with this email already exists" };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await prisma.user.create({
    data: {
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      email: parsed.data.email,
      passwordHash,
      phone: parsed.data.phone || null,
      countryId: parsed.data.countryId,
      termsAcceptedAt: new Date(),
      role: "CUSTOMER",
    },
  });

  await createAndSendVerificationEmail(parsed.data.email);

  return { success: true as const };
}

export async function registerPartner(input: PartnerRegisterInput) {
  const parsed = partnerRegisterSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    return { success: false as const, error: "An account with this email already exists" };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await prisma.user.create({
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
    },
  });

  await createAndSendVerificationEmail(parsed.data.email);

  return { success: true as const };
}

export async function verifyEmailToken(token: string) {
  return consumeVerificationToken(token);
}

export async function resendVerificationEmail(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  // Always report success so we don't leak which emails are registered.
  if (!user || user.emailVerified) return { success: true as const };
  await createAndSendVerificationEmail(email);
  return { success: true as const };
}

export async function requestPasswordReset(input: ForgotPasswordInput) {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });

  // Always report success so we don't leak which emails are registered.
  if (!user) return { success: true as const };

  const token = randomUUID();
  await prisma.verificationToken.create({
    data: {
      identifier: user.email,
      token,
      expires: new Date(Date.now() + RESET_TOKEN_TTL_MS),
    },
  });

  // TODO: wire a transactional email provider; logged for local development.
  console.info(`[password-reset] ${user.email}: /reset-password?token=${token}`);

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
