import type { EmailProvider, EmailMessage } from "@/lib/email/types";

/**
 * Calls Resend's HTTP API directly with fetch rather than pulling in the
 * `resend` SDK — the API is a single POST, and keeping this to fetch means
 * adding a real provider didn't require a new package dependency. Swapping
 * to SendGrid/SES/Postmark later is the same shape: implement EmailProvider
 * against that provider's API and select it in provider.ts.
 */
export function createResendProvider(apiKey: string, from: string): EmailProvider {
  return {
    name: "resend",
    async send(message: EmailMessage) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: message.to,
          subject: message.subject,
          html: message.html,
          text: message.text,
        }),
      });

      if (!response.ok) {
        const body = await response.text().catch(() => "");
        throw new Error(`Resend API error (${response.status}): ${body || response.statusText}`);
      }
    },
  };
}
