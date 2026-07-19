"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingInputProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  size?: "sm" | "md";
}

export function StarRatingInput({ label, value, onChange, size = "md" }: StarRatingInputProps) {
  const starSize = size === "sm" ? "h-4 w-4" : "h-6 w-6";

  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            aria-label={`${star} star${star === 1 ? "" : "s"}`}
            className="p-0.5"
          >
            <Star
              className={cn(starSize, star <= value ? "fill-gold text-gold" : "text-muted-foreground")}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
