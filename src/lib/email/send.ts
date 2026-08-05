import { emailProvider } from "@/lib/email/provider";
import { enqueueEmail } from "@/lib/email/queue";
import { logger } from "@/lib/logger";
import type { EmailMessage } from "@/lib/email/types";

/**
 * Every EmailService function (see email-service.ts) funnels through here.
 * Tries an immediate send; on failure, queues it for retry instead of
 * losing it — see queue.ts for the retry/backoff behavior and its
 * documented limits without Redis configured.
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  try {
    await emailProvider.send(message);
    logger.info("email.sent", { to: message.to, subject: message.subject, provider: emailProvider.name });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.warn("email.send_failed", { to: message.to, subject: message.subject, provider: emailProvider.name, error: errorMessage });
    await enqueueEmail(message, 1);
  }
}
