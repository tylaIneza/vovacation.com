import { renderEmailLayout, renderEmailButton } from "@/lib/email/templates/layout";
import { siteConfig } from "@/config/site";

export interface ReviewReminderProps {
  guestName: string;
  propertyName: string;
  reviewUrl: string;
}

export function reviewReminderEmail(props: ReviewReminderProps) {
  const subject = `How was your stay at ${props.propertyName}?`;

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hi ${props.guestName},</p>
    <p style="margin:0 0 16px;">We hope you enjoyed your stay at <strong>${props.propertyName}</strong>. Your review helps other travelers — and takes less than a minute.</p>
    ${renderEmailButton("Write a review", props.reviewUrl)}
    <p style="margin:16px 0 0;color:#7a8a97;">Thanks for choosing ${siteConfig.name}.</p>
  `;

  const text = [
    `Hi ${props.guestName},`,
    ``,
    `We hope you enjoyed your stay at ${props.propertyName}. Your review helps other travelers — and takes less than a minute.`,
    `${props.reviewUrl}`,
    ``,
    `Thanks for choosing ${siteConfig.name}.`,
  ].join("\n");

  return { subject, html: renderEmailLayout({ previewText: subject, bodyHtml }), text };
}
