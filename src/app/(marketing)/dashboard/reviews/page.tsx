import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MessageSquare, Star } from "lucide-react";
import { format } from "date-fns";
import { auth } from "@/lib/auth";
import { getUserReviews, getReviewableBookings } from "@/services/review.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Separator } from "@/components/ui/separator";
import { WriteReviewDialog } from "@/features/review/components/write-review-dialog";
import { EditReviewDialog } from "@/features/review/components/edit-review-dialog";
import { DeleteReviewButton } from "@/features/review/components/delete-review-button";

export const metadata: Metadata = { title: "My reviews", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

interface ReviewsPageProps {
  searchParams: Promise<{ bookingId?: string }>;
}

export default async function ReviewsPage({ searchParams }: ReviewsPageProps) {
  const { bookingId: highlightBookingId } = await searchParams;
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/dashboard/reviews");

  const [reviews, reviewable] = await Promise.all([
    getUserReviews(session.user.id),
    getReviewableBookings(session.user.id),
  ]);

  return (
    <div className="space-y-8">
      {reviewable.length > 0 ? (
        <section>
          <h2 className="font-display text-lg font-semibold">Share your experience</h2>
          <div className="mt-4 space-y-3">
            {reviewable.map((booking) => (
              <div
                key={booking.id}
                className="flex items-center justify-between rounded-xl border border-border p-4"
              >
                <div>
                  <p className="font-medium">{booking.property.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Stayed {format(booking.checkOutDate, "MMMM yyyy")}
                  </p>
                </div>
                <WriteReviewDialog
                  bookingId={booking.id}
                  propertyName={booking.property.name}
                  defaultOpen={booking.id === highlightBookingId}
                  trigger={<Button size="sm">Write a review</Button>}
                />
              </div>
            ))}
          </div>
          <Separator className="mt-8" />
        </section>
      ) : null}

      <section>
        <h2 className="font-display text-lg font-semibold">Your reviews</h2>
        {reviews.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No reviews yet"
            description="Reviews you write after a stay will show up here."
            className="mt-4"
          />
        ) : (
          <div className="mt-4 space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="rounded-xl border border-border p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/hotel/${review.property.slug}`}
                      className="font-medium hover:underline"
                    >
                      {review.property.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {format(review.createdAt, "MMMM d, yyyy")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={review.status === "APPROVED" ? "default" : "secondary"}>
                      {review.status === "APPROVED"
                        ? "Published"
                        : review.status === "HIDDEN"
                          ? "Hidden"
                          : "Pending approval"}
                    </Badge>
                    <span className="flex items-center gap-1 text-sm">
                      <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                      {review.rating}
                    </span>
                  </div>
                </div>
                {review.title ? <p className="mt-2 text-sm font-medium">{review.title}</p> : null}
                {review.comment ? (
                  <p className="mt-1 text-sm text-muted-foreground">{review.comment}</p>
                ) : null}
                <div className="mt-3 flex gap-2">
                  <EditReviewDialog review={review} />
                  <DeleteReviewButton reviewId={review.id} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
