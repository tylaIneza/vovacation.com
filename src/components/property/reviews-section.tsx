import { MessageSquare, Star } from "lucide-react";
import { RatingBreakdown } from "./rating-breakdown";
import { ReviewCard } from "./review-card";
import { EmptyState } from "@/components/ui/empty-state";
import { reviewScoreLabel } from "@/utils/reviews";
import type { PropertyReviewDetail } from "@/services/review.service";

export function ReviewsSection({ detail }: { detail: PropertyReviewDetail }) {
  if (detail.count === 0) {
    return (
      <div>
        <h2 className="font-display text-xl font-semibold">Reviews</h2>
        <EmptyState
          icon={MessageSquare}
          title="No reviews yet"
          description="Be the first to stay and share your experience."
          className="mt-4 py-10"
        />
      </div>
    );
  }

  return (
    <div>
      <h2 className="font-display text-xl font-semibold">Reviews</h2>

      <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-start">
        <div className="flex shrink-0 items-center gap-3">
          <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary-600 text-xl font-bold text-white">
            {detail.average.toFixed(1)}
          </span>
          <div>
            <p className="font-medium">{reviewScoreLabel(detail.average)}</p>
            <p className="flex items-center gap-1 text-sm text-muted-foreground">
              <Star className="h-3.5 w-3.5 fill-gold text-gold" />
              {detail.count} review{detail.count === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        <RatingBreakdown breakdown={detail.breakdown} />
      </div>

      <div className="mt-6">
        {detail.reviews.map((review) => (
          <ReviewCard
            key={review.id}
            reviewerName={review.reviewerName}
            reviewerAvatar={review.reviewerAvatar}
            reviewerBadges={review.reviewerBadges}
            rating={review.rating}
            title={review.title}
            comment={review.comment}
            createdAt={review.createdAt}
          />
        ))}
      </div>
    </div>
  );
}
