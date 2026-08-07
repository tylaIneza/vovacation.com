import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquare, Star } from "lucide-react";
import { format } from "date-fns";
import { getPendingReviews } from "@/services/admin/review.service";
import { ReviewModerationActions } from "@/components/admin/review-moderation-actions";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Moderate reviews" };
export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const reviews = await getPendingReviews();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Reviews</h1>
        <p className="text-sm text-muted-foreground">
          Pending customer reviews awaiting approval before they appear publicly.
        </p>
      </div>

      {reviews.length === 0 ? (
        <EmptyState icon={MessageSquare} title="All caught up" description="No reviews waiting for moderation." />
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="rounded-xl border border-border p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link href={`/hotel/${review.property.slug}`} className="font-medium hover:underline">
                    {review.property.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {review.user.firstName} {review.user.lastName} ({review.user.email}) ·{" "}
                    {format(review.createdAt, "MMM d, yyyy")}
                  </p>
                </div>
                <span className="flex items-center gap-1 text-sm">
                  <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                  {review.rating}
                </span>
              </div>
              {review.title ? <p className="mt-2 text-sm font-medium">{review.title}</p> : null}
              {review.comment ? (
                <p className="mt-1 text-sm text-muted-foreground">{review.comment}</p>
              ) : null}
              <div className="mt-3">
                <ReviewModerationActions reviewId={review.id} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
