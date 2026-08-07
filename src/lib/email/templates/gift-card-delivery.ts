import { renderEmailLayout } from "@/lib/email/templates/layout";
import { formatCurrency } from "@/utils/currency";
import { siteConfig } from "@/config/site";

export interface GiftCardDeliveryProps {
  recipientName: string;
  purchaserName?: string; // omitted for a self-purchase (no separate recipient)
  amount: number;
  currency: string;
  code: string;
  message?: string;
}

export function giftCardDeliveryEmail(props: GiftCardDeliveryProps) {
  const amount = formatCurrency(props.amount, props.currency);
  const subject = props.purchaserName
    ? `${props.purchaserName} sent you a ${amount} ${siteConfig.name} gift card`
    : `Your ${amount} ${siteConfig.name} gift card`;

  const intro = props.purchaserName
    ? `<strong>${props.purchaserName}</strong> sent you a gift card for your next trip.`
    : `Here's your gift card, ready to use on your next booking.`;

  const messageHtml = props.message
    ? `<p style="margin:0 0 16px;padding:12px 16px;background:#f7f9fa;border-radius:8px;font-style:italic;">&ldquo;${props.message}&rdquo;</p>`
    : "";

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hi ${props.recipientName},</p>
    <p style="margin:0 0 16px;">${intro}</p>
    ${messageHtml}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border:1px solid #e5e5e5;border-radius:8px;">
      <tr><td style="padding:12px 16px;color:#7a8a97;">Gift card code</td><td style="padding:12px 16px;text-align:right;font-weight:600;font-family:monospace;">${props.code}</td></tr>
      <tr><td style="padding:12px 16px;color:#7a8a97;">Value</td><td style="padding:12px 16px;text-align:right;font-weight:600;">${amount}</td></tr>
    </table>
    <p style="margin:16px 0 0;color:#7a8a97;">Enter this code at checkout on any stay or experience. No expiration.</p>
  `;

  const text = [
    `Hi ${props.recipientName},`,
    ``,
    props.purchaserName ? `${props.purchaserName} sent you a gift card for your next trip.` : `Here's your gift card, ready to use on your next booking.`,
    ``,
    props.message ? `"${props.message}"` : ``,
    `Gift card code: ${props.code}`,
    `Value: ${amount}`,
    ``,
    `Enter this code at checkout on any stay or experience. No expiration.`,
    ``,
    siteConfig.name,
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, html: renderEmailLayout({ previewText: subject, bodyHtml }), text };
}
