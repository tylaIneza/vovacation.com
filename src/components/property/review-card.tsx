import { format } from "date-fns";
import { Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { GUEST_BADGE_DEFINITIONS, type GuestBadgeId } from "@/lib/badges";

interface ReviewCardProps {
  reviewerName: string;
  reviewerAvatar: string | null;
  reviewerBadges: GuestBadgeId[];
  rating: number;
  title: string | null;
  comment: string | null;
  createdAt: Date;
}

export function ReviewCard({
  reviewerName,
  reviewerAvatar,
  reviewerBadges,
  rating,
  title,
  comment,
  createdAt,
}: ReviewCardProps) {
  return (
    <div className="border-b border-border py-4 last:border-0">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
          {reviewerAvatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={reviewerAvatar} alt={reviewerName} className="h-full w-full object-cover" />
          ) : (
            reviewerName.charAt(0)
          )}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-sm font-medium">{reviewerName}</p>
            {reviewerBadges.map((badgeId) => (
              <Badge key={badgeId} variant="outline" title={GUEST_BADGE_DEFINITIONS[badgeId].description}>
                {GUEST_BADGE_DEFINITIONS[badgeId].label}
              </Badge>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{format(createdAt, "MMMM yyyy")}</p>
        </div>
        <span className="ml-auto flex items-center gap-1 rounded-md bg-primary-600 px-1.5 py-0.5 text-xs font-semibold text-white">
          <Star className="h-3 w-3 fill-white" />
          {rating}
        </span>
      </div>
      {title ? <p className="mt-2 text-sm font-medium">{title}</p> : null}
      {comment ? <p className="mt-1 text-sm text-muted-foreground">{comment}</p> : null}
    </div>
  );
}
