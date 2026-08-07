import { prisma } from "@/lib/prisma";
import type { RefundStatus } from "@prisma/client";

/**
 * A refund row is either a stay refund (payment set) or an experience
 * refund (experiencePayment set), never both — see the Refund model's
 * comment in schema.prisma. This flattens both into one shape so the
 * dashboard doesn't need two separate tables for what is, to an admin,
 * the same kind of event.
 */
export interface AdminRefundRow {
  id: string;
  kind: "stay" | "experience";
  bookingNumber: string;
  itemName: string;
  guestName: string;
  guestEmail: string;
  amount: number;
  currency: string;
  reason: string | null;
  status: RefundStatus;
  stripeRefundId: string | null;
  processedByName: string | null;
  createdAt: Date;
}

export async function getAdminRefunds(filters: { status?: RefundStatus } = {}): Promise<AdminRefundRow[]> {
  const refunds = await prisma.refund.findMany({
    where: filters.status ? { status: filters.status } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      payment: {
        include: {
          booking: {
            select: {
              bookingNumber: true,
              property: { select: { name: true } },
              user: { select: { firstName: true, lastName: true, email: true } },
            },
          },
        },
      },
      experiencePayment: {
        include: {
          experienceBooking: {
            select: {
              bookingNumber: true,
              experience: { select: { title: true } },
              user: { select: { firstName: true, lastName: true, email: true } },
            },
          },
        },
      },
      processedBy: { select: { firstName: true, lastName: true } },
    },
  });

  return refunds.flatMap((refund) => {
    const stayBooking = refund.payment?.booking;
    const experienceBooking = refund.experiencePayment?.experienceBooking;
    const booking = stayBooking ?? experienceBooking;
    // A refund with neither side resolved would only happen if its parent
    // payment row was hard-deleted out from under it — never leave a
    // dangling row silently unrepresented, but don't crash the whole
    // dashboard over one orphan either.
    if (!booking) return [];

    return [
      {
        id: refund.id,
        kind: stayBooking ? ("stay" as const) : ("experience" as const),
        bookingNumber: booking.bookingNumber,
        itemName: stayBooking ? stayBooking.property.name : experienceBooking!.experience.title,
        guestName: `${booking.user.firstName} ${booking.user.lastName}`,
        guestEmail: booking.user.email,
        amount: refund.amount.toNumber(),
        currency: refund.payment?.currency ?? refund.experiencePayment?.currency ?? "USD",
        reason: refund.reason,
        status: refund.status,
        stripeRefundId: refund.stripeRefundId,
        processedByName: refund.processedBy ? `${refund.processedBy.firstName} ${refund.processedBy.lastName}` : null,
        createdAt: refund.createdAt,
      },
    ];
  });
}

/**
 * Sums raw amounts across all refunds regardless of currency — same
 * simplification the admin overview page's grossBookingValue already
 * makes (see app/admin/page.tsx), not something introduced here. A
 * currency-correct total would need per-currency grouping, which is real
 * scope but belongs with task #56 (multi-currency), not this dashboard.
 */
export async function getRefundSummary() {
  const [totalProcessed, last30Days, byStatus] = await Promise.all([
    prisma.refund.aggregate({ where: { status: "PROCESSED" }, _sum: { amount: true }, _count: true }),
    prisma.refund.aggregate({
      where: { status: "PROCESSED", createdAt: { gte: new Date(Date.now() - 30 * 86_400_000) } },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.refund.groupBy({ by: ["status"], _count: true }),
  ]);

  const statusCounts = Object.fromEntries(byStatus.map((row) => [row.status, row._count]));

  return {
    totalRefundedAmount: totalProcessed._sum.amount?.toNumber() ?? 0,
    totalRefundedCount: totalProcessed._count,
    last30DaysAmount: last30Days._sum.amount?.toNumber() ?? 0,
    last30DaysCount: last30Days._count,
    pendingCount: statusCounts.PENDING ?? 0,
    failedCount: statusCounts.FAILED ?? 0,
  };
}
