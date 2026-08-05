import type { EmailProvider, EmailMessage } from "@/lib/email/types";

/**
 * Zero-config fallback — logs the email instead of sending it, exactly like
 * the console.info calls this replaces (see git history of
 * booking.service.ts, auth.actions.ts, email-verification.ts). Used
 * whenever no real provider is configured, same "runs without X until it's
 * provisioned" pattern as redis.ts/cloudinary.ts/stripe.ts.
 */
export const consoleProvider: EmailProvider = {
  name: "console",
  async send(message: EmailMessage) {
    console.info(`[email:console] to=${message.to} subject="${message.subject}"\n${message.text}`);
  },
};
