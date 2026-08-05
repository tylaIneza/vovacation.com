import { renderEmailLayout, renderEmailButton } from "@/lib/email/templates/layout";

export interface PasswordResetProps {
  resetUrl: string;
}

export function passwordResetEmail(props: PasswordResetProps) {
  const subject = "Reset your password";

  const bodyHtml = `
    <p style="margin:0 0 16px;">We received a request to reset your password. Click below to choose a new one — this link expires in 1 hour.</p>
    ${renderEmailButton("Reset password", props.resetUrl)}
    <p style="margin:16px 0 0;color:#7a8a97;">If you didn't request this, you can safely ignore this email — your password won't be changed.</p>
  `;

  const text = [
    `We received a request to reset your password.`,
    ``,
    `Reset it here (expires in 1 hour): ${props.resetUrl}`,
    ``,
    `If you didn't request this, you can safely ignore this email — your password won't be changed.`,
  ].join("\n");

  return { subject, html: renderEmailLayout({ previewText: subject, bodyHtml }), text };
}
