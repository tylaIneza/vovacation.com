import { prisma } from "@/lib/prisma";
import { pointsToDollars } from "@/services/loyalty.service";
import { nightsBetween } from "@/utils/date";

/**
 * Invoices are built entirely from data that's actually persisted per
 * booking (the final totalAmount, gift-card/loyalty redemptions tied to
 * this booking's id, the Payment row, and any Refund rows) — never a
 * reconstructed room/tax/fee breakdown. Neither the room's price-per-night
 * at booking time nor any coupon discount is snapshotted anywhere in the
 * schema, so recomputing one after the fact (from today's room price)
 * could silently misstate history if the partner has since changed the
 * price. `totalAmount` is the one number guaranteed to still be correct.
 */

export interface InvoiceCredit {
  label: string;
  amount: number;
}

export interface InvoiceRefund {
  amount: number;
  reason: string | null;
  createdAt: Date;
}

export interface BookingInvoiceData {
  kind: "stay" | "experience";
  bookingNumber: string;
  issuedAt: Date;
  currency: string;
  guestName: string;
  guestEmail: string;
  itemTitle: string;
  itemLocation: string;
  itemDateLine: string;
  totalAmount: number;
  credits: InvoiceCredit[];
  amountCharged: number | null;
  paymentProvider: string | null;
  paymentStatus: string | null;
  paidAt: Date | null;
  refunds: InvoiceRefund[];
}

async function sumGiftCardCredit(where: { bookingId: string } | { experienceBookingId: string }) {
  const rows = await prisma.giftCardRedemption.findMany({ where, select: { amount: true } });
  return rows.reduce((sum, row) => sum + row.amount.toNumber(), 0);
}

export async function getStayBookingInvoice(
  bookingId: string,
  requesterId: string,
  isAdmin: boolean,
): Promise<BookingInvoiceData | null> {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      user: { select: { firstName: true, lastName: true, email: true } },
      property: { select: { name: true, city: { select: { name: true } }, country: { select: { name: true } } } },
      room: { select: { name: true } },
      payment: { include: { refunds: true } },
      loyaltyTransactions: { where: { type: "REDEEMED" }, select: { points: true } },
    },
  });
  if (!booking || (booking.userId !== requesterId && !isAdmin)) return null;

  const giftCardCredit = await sumGiftCardCredit({ bookingId });
  const loyaltyPointsRedeemed = booking.loyaltyTransactions.reduce((sum, t) => sum + Math.abs(t.points), 0);
  const loyaltyCredit = pointsToDollars(loyaltyPointsRedeemed);

  const credits: InvoiceCredit[] = [];
  if (giftCardCredit > 0) credits.push({ label: "Gift card credit", amount: giftCardCredit });
  if (loyaltyCredit > 0) credits.push({ label: "Loyalty points credit", amount: loyaltyCredit });

  const nights = nightsBetween(booking.checkInDate, booking.checkOutDate);

  return {
    kind: "stay",
    bookingNumber: booking.bookingNumber,
    issuedAt: booking.createdAt,
    currency: booking.currency,
    guestName: `${booking.user.firstName} ${booking.user.lastName}`,
    guestEmail: booking.user.email,
    itemTitle: `${booking.property.name} — ${booking.room.name}`,
    itemLocation: `${booking.property.city.name}, ${booking.property.country.name}`,
    itemDateLine: `${nights} night${nights === 1 ? "" : "s"} · ${booking.checkInDate.toDateString()} – ${booking.checkOutDate.toDateString()} · ${booking.adults + booking.children} guest${booking.adults + booking.children === 1 ? "" : "s"}`,
    totalAmount: booking.totalAmount.toNumber(),
    credits,
    amountCharged: booking.payment?.amount.toNumber() ?? null,
    paymentProvider: booking.payment?.provider ?? null,
    paymentStatus: booking.payment?.status ?? null,
    paidAt: booking.payment?.paidAt ?? null,
    refunds: (booking.payment?.refunds ?? []).map((r) => ({
      amount: r.amount.toNumber(),
      reason: r.reason,
      createdAt: r.createdAt,
    })),
  };
}

export async function getExperienceBookingInvoice(
  bookingId: string,
  requesterId: string,
  isAdmin: boolean,
): Promise<BookingInvoiceData | null> {
  const booking = await prisma.experienceBooking.findUnique({
    where: { id: bookingId },
    include: {
      user: { select: { firstName: true, lastName: true, email: true } },
      experience: { select: { title: true, city: { select: { name: true, country: { select: { name: true } } } } } },
      payment: { include: { refunds: true } },
    },
  });
  if (!booking || (booking.userId !== requesterId && !isAdmin)) return null;

  const giftCardCredit = await sumGiftCardCredit({ experienceBookingId: bookingId });
  const credits: InvoiceCredit[] = [];
  if (giftCardCredit > 0) credits.push({ label: "Gift card credit", amount: giftCardCredit });

  return {
    kind: "experience",
    bookingNumber: booking.bookingNumber,
    issuedAt: booking.createdAt,
    currency: booking.currency,
    guestName: `${booking.user.firstName} ${booking.user.lastName}`,
    guestEmail: booking.user.email,
    itemTitle: booking.experience.title,
    itemLocation: `${booking.experience.city.name}, ${booking.experience.city.country.name}`,
    itemDateLine: `${booking.date.toDateString()} at ${booking.timeSlot} · ${booking.participants} participant${booking.participants === 1 ? "" : "s"}`,
    totalAmount: booking.totalAmount.toNumber(),
    credits,
    amountCharged: booking.payment?.amount.toNumber() ?? null,
    paymentProvider: booking.payment?.provider ?? null,
    paymentStatus: booking.payment?.status ?? null,
    paidAt: booking.payment?.paidAt ?? null,
    refunds: (booking.payment?.refunds ?? []).map((r) => ({
      amount: r.amount.toNumber(),
      reason: r.reason,
      createdAt: r.createdAt,
    })),
  };
}
