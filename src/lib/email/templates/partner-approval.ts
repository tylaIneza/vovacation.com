import { renderEmailLayout, renderEmailButton } from "@/lib/email/templates/layout";

export interface PartnerApprovalProps {
  ownerName: string;
  propertyName: string;
  propertyUrl: string;
}

export function partnerApprovalEmail(props: PartnerApprovalProps) {
  const subject = `"${props.propertyName}" is approved and live`;

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hi ${props.ownerName},</p>
    <p style="margin:0 0 16px;">Great news — <strong>${props.propertyName}</strong> has passed review and is now live and bookable on the platform.</p>
    ${renderEmailButton("View listing", props.propertyUrl)}
  `;

  const text = [
    `Hi ${props.ownerName},`,
    ``,
    `Great news — ${props.propertyName} has passed review and is now live and bookable.`,
    ``,
    `View your listing: ${props.propertyUrl}`,
  ].join("\n");

  return { subject, html: renderEmailLayout({ previewText: subject, bodyHtml }), text };
}
