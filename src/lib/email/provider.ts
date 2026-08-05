import type { EmailProvider } from "@/lib/email/types";
import { consoleProvider } from "@/lib/email/providers/console-provider";
import { createResendProvider } from "@/lib/email/providers/resend-provider";

const globalForEmail = globalThis as unknown as { emailProvider: EmailProvider | undefined };

/**
 * RESEND_API_KEY configured → real email. Otherwise console — same
 * "runs without X until it's provisioned" pattern as redis.ts/cloudinary.ts.
 */
function selectProvider(): EmailProvider {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return consoleProvider;

  const from = process.env.EMAIL_FROM || "VOVACATION <no-reply@vovacation.com>";
  return createResendProvider(apiKey, from);
}

export const emailProvider: EmailProvider = globalForEmail.emailProvider ?? selectProvider();

if (process.env.NODE_ENV !== "production") globalForEmail.emailProvider = emailProvider;
