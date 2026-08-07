import { renderEmailLayout, renderEmailButton } from "@/lib/email/templates/layout";
import { formatCurrency } from "@/utils/currency";
import { siteConfig } from "@/config/site";

export interface ReferralRewardProps {
  recipientName: string;
  rewardAmount: number;
  currency: string;
  giftCardCode: string;
  /** "referred" — you referred someone and they completed a stay.
   * "referred_by" — you were the one referred, and just completed your first stay. */
  reason: "referred" | "referred_by";
  dashboardUrl: string;
}

export function referralRewardEmail(props: ReferralRewardProps) {
  const amount = formatCurrency(props.rewardAmount, props.currency);
  const subject = `You earned a ${amount} reward — ${siteConfig.name}`;

  const context =
    props.reason === "referred"
      ? "Someone you referred just completed their first stay"
      : "Thanks for completing your first stay with a referral";

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hi ${props.recipientName},</p>
    <p style="margin:0 0 16px;">${context} — here's a <strong>${amount}</strong> gift card on us.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border:1px solid #e5e5e5;border-radius:8px;">
      <tr><td style="padding:12px 16px;color:#7a8a97;">Gift card code</td><td style="padding:12px 16px;text-align:right;font-weight:600;font-family:monospace;">${props.giftCardCode}</td></tr>
      <tr><td style="padding:12px 16px;color:#7a8a97;">Value</td><td style="padding:12px 16px;text-align:right;font-weight:600;">${amount}</td></tr>
    </table>
    <p style="margin:0 0 16px;">It's already applied to your account and ready to use on your next booking.</p>
    ${renderEmailButton("View your rewards", props.dashboardUrl)}
  `;

  const text = [
    `Hi ${props.recipientName},`,
    ``,
    `${context} — here's a ${amount} gift card on us.`,
    ``,
    `Gift card code: ${props.giftCardCode}`,
    `Value: ${amount}`,
    ``,
    `It's already applied to your account and ready to use on your next booking.`,
    `${props.dashboardUrl}`,
    ``,
    siteConfig.name,
  ].join("\n");

  return { subject, html: renderEmailLayout({ previewText: subject, bodyHtml }), text };
}
