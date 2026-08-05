"use client";

import { Minus, Plus, Users } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface GuestCounts {
  adults: number;
  children: number;
  rooms: number;
}

interface GuestsPickerProps {
  value: GuestCounts;
  onChange: (value: GuestCounts) => void;
  className?: string;
}

const FIELDS: { key: keyof GuestCounts; label: string; min: number; hint?: string }[] = [
  { key: "adults", label: "Adults", min: 1 },
  { key: "children", label: "Children", min: 0 },
  { key: "rooms", label: "Rooms", min: 1 },
];

export function GuestsPicker({ value, onChange, className }: GuestsPickerProps) {
  const summary = `${value.adults + value.children} guest${
    value.adults + value.children === 1 ? "" : "s"
  } · ${value.rooms} room${value.rooms === 1 ? "" : "s"}`;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm hover:bg-muted/60",
            className,
          )}
        >
          <Users className="h-4 w-4 shrink-0 text-primary" />
          <span className="truncate">{summary}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-4">
        {FIELDS.map((field) => (
          <div key={field.key} className="flex items-center justify-between">
            <span className="text-sm font-medium">{field.label}</span>
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-7 w-7 rounded-full"
                disabled={value[field.key] <= field.min}
                aria-label={`Decrease ${field.label.toLowerCase()}`}
                onClick={() =>
                  onChange({ ...value, [field.key]: Math.max(field.min, value[field.key] - 1) })
                }
              >
                <Minus className="h-3 w-3" />
              </Button>
              <span className="w-4 text-center text-sm">{value[field.key]}</span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-7 w-7 rounded-full"
                aria-label={`Increase ${field.label.toLowerCase()}`}
                onClick={() => onChange({ ...value, [field.key]: value[field.key] + 1 })}
              >
                <Plus className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}
