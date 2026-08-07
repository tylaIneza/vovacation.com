"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { StarRatingInput } from "./star-rating-input";
import { createReview } from "@/actions/review.actions";

interface WriteReviewDialogProps {
  bookingId: string;
  propertyName: string;
  trigger: React.ReactNode;
  defaultOpen?: boolean;
}

export function WriteReviewDialog({
  bookingId,
  propertyName,
  trigger,
  defaultOpen = false,
}: WriteReviewDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(defaultOpen);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(5);
  const [cleanliness, setCleanliness] = useState(5);
  const [comfort, setComfort] = useState(5);
  const [location, setLocation] = useState(5);
  const [facilities, setFacilities] = useState(5);
  const [staff, setStaff] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);

    const result = await createReview({
      bookingId,
      rating,
      cleanliness,
      comfort,
      location,
      facilities,
      staff,
      title: title || undefined,
      comment: comment || undefined,
    });

    setSubmitting(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Thanks for your review — it'll appear once approved.");
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Review {propertyName}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <StarRatingInput label="Overall rating" value={rating} onChange={setRating} />
          <div className="space-y-2 rounded-lg bg-muted/50 p-3">
            <StarRatingInput label="Cleanliness" value={cleanliness} onChange={setCleanliness} size="sm" />
            <StarRatingInput label="Comfort" value={comfort} onChange={setComfort} size="sm" />
            <StarRatingInput label="Location" value={location} onChange={setLocation} size="sm" />
            <StarRatingInput label="Facilities" value={facilities} onChange={setFacilities} size="sm" />
            <StarRatingInput label="Staff" value={staff} onChange={setStaff} size="sm" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="review-title">Title (optional)</Label>
            <Input id="review-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="review-comment">Your review (optional)</Label>
            <Textarea
              id="review-comment"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="submit" className="gap-2" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {submitting ? "Submitting…" : "Submit review"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
