import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { EmailService } from "@/lib/email/email-service";

const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

/** Creates a verification token and sends the verification email via EmailService (see src/lib/email/). */
export async function createAndSendVerificationEmail(email: string) {
  const token = randomUUID();
  await prisma.verificationToken.create({
    data: {
      identifier: email,
      token,
      expires: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
    },
  });

  const origin = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  await EmailService.sendEmailVerification(email, `${origin}/verify-email?token=${token}`);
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
