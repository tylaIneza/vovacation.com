import { renderEmailLayout } from "@/lib/email/templates/layout";
import { formatCurrency } from "@/utils/currency";
import { siteConfig } from "@/config/site";

export interface BookingCancellationProps {
  guestName: string;
  propertyName: string;
  bookingNumber: string;
  refunded: boolean;
  amount: number;
  currency: string;
}

export function bookingCancellationEmail(props: BookingCancellationProps) {
  const amount = formatCurrency(props.amount, props.currency);
  const subject = `Booking cancelled — ${props.propertyName} (${props.bookingNumber})`;

  const refundLine = props.refunded
    ? `<p style="margin:0 0 16px;">A refund of <strong>${amount}</strong> has been issued to your original payment method. It may take a few business days to appear.</p>`
    : `<p style="margin:0 0 16px;">No payment had been completed for this booking, so there's nothing to refund.</p>`;

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hi ${props.guestName},</p>
    <p style="margin:0 0 16px;">Your booking at <strong>${props.propertyName}</strong> (confirmation #${props.bookingNumber}) has been cancelled.</p>
    ${refundLine}
    <p style="margin:16px 0 0;color:#7a8a97;">If you didn't request this cancellation, please contact us right away.</p>
  `;

  const text = [
    `Hi ${props.guestName},`,
    ``,
    `Your booking at ${props.propertyName} (confirmation #${props.bookingNumber}) has been cancelled.`,
    ``,
    props.refunded
      ? `A refund of ${amount} has been issued to your original payment method. It may take a few business days to appear.`
      : `No payment had been completed for this booking, so there's nothing to refund.`,
    ``,
    `If you didn't request this cancellation, please contact us right away.`,
    ``,
    siteConfig.name,
  ].join("\n");

  return { subject, html: renderEmailLayout({ previewText: subject, bodyHtml }), text };
}
