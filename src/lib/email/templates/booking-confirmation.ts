import { format } from "date-fns";
import { renderEmailLayout, renderEmailButton } from "@/lib/email/templates/layout";
import { formatCurrency } from "@/utils/currency";
import { siteConfig } from "@/config/site";

export interface BookingConfirmationProps {
  guestName: string;
  propertyName: string;
  roomName: string;
  bookingNumber: string;
  checkInDate: Date;
  checkOutDate: Date;
  totalAmount: number;
  currency: string;
  confirmationUrl: string;
}

export function bookingConfirmationEmail(props: BookingConfirmationProps) {
  const checkIn = format(props.checkInDate, "MMM d, yyyy");
  const checkOut = format(props.checkOutDate, "MMM d, yyyy");
  const total = formatCurrency(props.totalAmount, props.currency);
  const subject = `Booking confirmed — ${props.propertyName} (${props.bookingNumber})`;

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hi ${props.guestName},</p>
    <p style="margin:0 0 16px;">Your stay at <strong>${props.propertyName}</strong> is confirmed. Here are the details:</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border:1px solid #e5e5e5;border-radius:8px;">
      <tr><td style="padding:12px 16px;color:#7a8a97;">Confirmation #</td><td style="padding:12px 16px;text-align:right;font-weight:600;">${props.bookingNumber}</td></tr>
      <tr><td style="padding:12px 16px;color:#7a8a97;">Room</td><td style="padding:12px 16px;text-align:right;">${props.roomName}</td></tr>
      <tr><td style="padding:12px 16px;color:#7a8a97;">Check-in</td><td style="padding:12px 16px;text-align:right;">${checkIn}</td></tr>
      <tr><td style="padding:12px 16px;color:#7a8a97;">Check-out</td><td style="padding:12px 16px;text-align:right;">${checkOut}</td></tr>
      <tr><td style="padding:12px 16px;color:#7a8a97;font-weight:600;">Total paid</td><td style="padding:12px 16px;text-align:right;font-weight:600;">${total}</td></tr>
    </table>
    ${renderEmailButton("View booking", props.confirmationUrl)}
    <p style="margin:16px 0 0;color:#7a8a97;">Safe travels from all of us at ${siteConfig.name}.</p>
  `;

  const text = [
    `Hi ${props.guestName},`,
    ``,
    `Your stay at ${props.propertyName} is confirmed.`,
    ``,
    `Confirmation #: ${props.bookingNumber}`,
    `Room: ${props.roomName}`,
    `Check-in: ${checkIn}`,
    `Check-out: ${checkOut}`,
    `Total paid: ${total}`,
    ``,
    `View your booking: ${props.confirmationUrl}`,
    ``,
    `Safe travels from all of us at ${siteConfig.name}.`,
  ].join("\n");

  return { subject, html: renderEmailLayout({ previewText: subject, bodyHtml }), text };
}
