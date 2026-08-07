import { renderEmailLayout } from "@/lib/email/templates/layout";
import { formatCurrency } from "@/utils/currency";
import { siteConfig } from "@/config/site";

export interface BookingCancellationProps {
  guestName: string;
  propertyName: string;
  bookingNumber: string;
  /** Whether a payment existed to refund at all — false only means "nothing
   * was ever charged," not "nothing was refunded" (that's refundAmount). */
  hadPayment: boolean;
  refundAmount: number;
  refundPercent: number;
  currency: string;
}

export function bookingCancellationEmail(props: BookingCancellationProps) {
  const amount = formatCurrency(props.refundAmount, props.currency);
  const subject = `Booking cancelled — ${props.propertyName} (${props.bookingNumber})`;

  const refundLine = !props.hadPayment
    ? `<p style="margin:0 0 16px;">No payment had been completed for this booking, so there's nothing to refund.</p>`
    : props.refundAmount <= 0
      ? `<p style="margin:0 0 16px;">Based on this property's cancellation policy, this booking is not eligible for a refund at this point.</p>`
      : `<p style="margin:0 0 16px;">A ${props.refundPercent < 100 ? `partial refund (${props.refundPercent}%) of ` : "refund of "}<strong>${amount}</strong> has been issued to your original payment method, per this property's cancellation policy. It may take a few business days to appear.</p>`;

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
    !props.hadPayment
      ? `No payment had been completed for this booking, so there's nothing to refund.`
      : props.refundAmount <= 0
        ? `Based on this property's cancellation policy, this booking is not eligible for a refund at this point.`
        : `A ${props.refundPercent < 100 ? `partial refund (${props.refundPercent}%) of ` : "refund of "}${amount} has been issued to your original payment method, per this property's cancellation policy. It may take a few business days to appear.`,
    ``,
    `If you didn't request this cancellation, please contact us right away.`,
    ``,
    siteConfig.name,
  ].join("\n");

  return { subject, html: renderEmailLayout({ previewText: subject, bodyHtml }), text };
}
