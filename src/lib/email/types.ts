export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Everything a real provider (SendGrid, Resend, SES, Postmark, ...) needs to
 * implement to be swapped in — see providers/resend-provider.ts for the one
 * concrete implementation and providers/console-provider.ts for the
 * zero-config local-dev fallback. Adding another provider is exactly this
 * interface plus a branch in provider.ts's selection — nothing else in the
 * app (templates, EmailService, the retry queue) needs to change.
 */
export interface EmailProvider {
  readonly name: string;
  send(message: EmailMessage): Promise<void>;
}
