import type { OwnerVerificationStatus } from "@prisma/client";

/**
 * Guest and partner badges are computed at read-time from existing
 * booking/review/verification data — there's no Badge table. Keeping the
 * thresholds here, as pure functions, means the same rule is used
 * everywhere a badge is shown (review cards, dashboards, "Hosted by")
 * instead of drifting between call sites.
 */

export type GuestBadgeId = "verified" | "frequent_traveler" | "elite_traveler" | "top_reviewer";

export interface GuestBadgeDefinition {
  id: GuestBadgeId;
  label: string;
  description: string;
}

export const GUEST_BADGE_DEFINITIONS: Record<GuestBadgeId, GuestBadgeDefinition> = {
  verified: { id: "verified", label: "Verified guest", description: "Confirmed their email address" },
  frequent_traveler: { id: "frequent_traveler", label: "Frequent traveler", description: "5+ completed stays" },
  elite_traveler: { id: "elite_traveler", label: "Elite traveler", description: "15+ completed stays" },
  top_reviewer: { id: "top_reviewer", label: "Top reviewer", description: "5+ reviews written" },
};

const FREQUENT_TRAVELER_MIN_STAYS = 5;
const ELITE_TRAVELER_MIN_STAYS = 15;
const TOP_REVIEWER_MIN_REVIEWS = 5;

export interface GuestBadgeInput {
  emailVerified: boolean;
  completedBookingsCount: number;
  approvedReviewsCount: number;
}

export function computeGuestBadges(input: GuestBadgeInput): GuestBadgeId[] {
  const badges: GuestBadgeId[] = [];
  if (input.emailVerified) badges.push("verified");
  if (input.completedBookingsCount >= ELITE_TRAVELER_MIN_STAYS) badges.push("elite_traveler");
  else if (input.completedBookingsCount >= FREQUENT_TRAVELER_MIN_STAYS) badges.push("frequent_traveler");
  if (input.approvedReviewsCount >= TOP_REVIEWER_MIN_REVIEWS) badges.push("top_reviewer");
  return badges;
}

export type PartnerBadgeId = "verified_partner" | "new_host" | "top_rated" | "superhost";

export interface PartnerBadgeDefinition {
  id: PartnerBadgeId;
  label: string;
  description: string;
}

export const PARTNER_BADGE_DEFINITIONS: Record<PartnerBadgeId, PartnerBadgeDefinition> = {
  verified_partner: { id: "verified_partner", label: "Verified partner", description: "Identity verified by VOVACATION" },
  new_host: { id: "new_host", label: "New host", description: "Just getting started" },
  top_rated: { id: "top_rated", label: "Top rated", description: "4.5+ average rating across 5+ completed stays" },
  superhost: { id: "superhost", label: "Superhost", description: "4.8+ average rating, 10+ completed stays, under 5% cancellations" },
};

const TOP_RATED_MIN_BOOKINGS = 5;
const TOP_RATED_MIN_RATING = 4.5;
const SUPERHOST_MIN_BOOKINGS = 10;
const SUPERHOST_MIN_RATING = 4.8;
const SUPERHOST_MAX_CANCELLATION_RATE = 0.05;

export interface PartnerBadgeInput {
  verificationStatus: OwnerVerificationStatus | null;
  completedBookingsCount: number;
  cancelledBookingsCount: number;
  averageRating: number | null;
}

export function computePartnerBadges(input: PartnerBadgeInput): PartnerBadgeId[] {
  const badges: PartnerBadgeId[] = [];
  if (input.verificationStatus === "APPROVED") badges.push("verified_partner");

  const decidedBookings = input.completedBookingsCount + input.cancelledBookingsCount;
  const cancellationRate = decidedBookings > 0 ? input.cancelledBookingsCount / decidedBookings : 0;
  const rating = input.averageRating ?? 0;

  if (
    input.completedBookingsCount >= SUPERHOST_MIN_BOOKINGS &&
    rating >= SUPERHOST_MIN_RATING &&
    cancellationRate <= SUPERHOST_MAX_CANCELLATION_RATE
  ) {
    badges.push("superhost");
  } else if (input.completedBookingsCount >= TOP_RATED_MIN_BOOKINGS && rating >= TOP_RATED_MIN_RATING) {
    badges.push("top_rated");
  } else if (input.completedBookingsCount < TOP_RATED_MIN_BOOKINGS) {
    badges.push("new_host");
  }

  return badges;
}
