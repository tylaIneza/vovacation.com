import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";

const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Creates a verification token and "sends" the email. No transactional email
 * provider is configured in this project (same gap as requestPasswordReset in
 * auth.actions.ts) — the link is logged for local development instead of
 * silently pretending an email went out.
 */
export async function createAndSendVerificationEmail(email: string) {
  const token = randomUUID();
  await prisma.verificationToken.create({
    data: {
      identifier: email,
      token,
      expires: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
    },
  });

  console.info(`[email-verification] ${email}: /verify-email?token=${token}`);
  return token;
}

export async function consumeVerificationToken(token: string) {
  const verificationToken = await prisma.verificationToken.findFirst({ where: { token } });
  if (!verificationToken || verificationToken.expires < new Date()) {
    return { success: false as const, error: "This verification link is invalid or has expired" };
  }

  await prisma.user.update({
    where: { email: verificationToken.identifier },
    data: { emailVerified: new Date() },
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
