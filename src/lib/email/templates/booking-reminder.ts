import { format } from "date-fns";
import { renderEmailLayout, renderEmailButton } from "@/lib/email/templates/layout";
import { siteConfig } from "@/config/site";

export interface BookingReminderProps {
  guestName: string;
  propertyName: string;
  bookingNumber: string;
  checkInDate: Date;
  address: string | null;
  confirmationUrl: string;
}

export function bookingReminderEmail(props: BookingReminderProps) {
  const checkIn = format(props.checkInDate, "EEEE, MMMM d");
  const subject = `Your stay at ${props.propertyName} is tomorrow`;

  const bodyHtml = `
    <p style="margin:0 0 16px;">Hi ${props.guestName},</p>
    <p style="margin:0 0 16px;">Just a reminder — your stay at <strong>${props.propertyName}</strong> starts <strong>${checkIn}</strong>.</p>
    ${props.address ? `<p style="margin:0 0 16px;color:#7a8a97;">${props.address}</p>` : ""}
    <p style="margin:0 0 16px;">Confirmation #${props.bookingNumber}</p>
    ${renderEmailButton("View booking details", props.confirmationUrl)}
    <p style="margin:16px 0 0;color:#7a8a97;">Safe travels from all of us at ${siteConfig.name}.</p>
  `;

  const text = [
    `Hi ${props.guestName},`,
    ``,
    `Just a reminder — your stay at ${props.propertyName} starts ${checkIn}.`,
    props.address ? props.address : ``,
    ``,
    `Confirmation #${props.bookingNumber}`,
    `${props.confirmationUrl}`,
    ``,
    `Safe travels from all of us at ${siteConfig.name}.`,
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, html: renderEmailLayout({ previewText: subject, bodyHtml }), text };
}
