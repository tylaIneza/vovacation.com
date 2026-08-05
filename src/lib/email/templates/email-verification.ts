import { renderEmailLayout, renderEmailButton } from "@/lib/email/templates/layout";

export interface EmailVerificationProps {
  verifyUrl: string;
}

export function emailVerificationEmail(props: EmailVerificationProps) {
  const subject = "Verify your email address";

  const bodyHtml = `
    <p style="margin:0 0 16px;">Thanks for signing up! Confirm your email address to activate your account — this link expires in 24 hours.</p>
    ${renderEmailButton("Verify email", props.verifyUrl)}
    <p style="margin:16px 0 0;color:#7a8a97;">If you didn't create an account, you can ignore this email.</p>
  `;

  const text = [
    `Thanks for signing up! Confirm your email address to activate your account.`,
    ``,
    `Verify here (expires in 24 hours): ${props.verifyUrl}`,
    ``,
    `If you didn't create an account, you can ignore this email.`,
  ].join("\n");

  return { subject, html: renderEmailLayout({ previewText: subject, bodyHtml }), text };
}
