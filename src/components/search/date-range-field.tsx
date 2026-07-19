"use client";

import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { CalendarDays } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { formatDateRange } from "@/utils/date";
import { cn } from "@/lib/utils";

interface DateRangeFieldProps {
  value: DateRange | undefined;
  onChange: (value: DateRange | undefined) => void;
  className?: string;
}

export function DateRangeField({ value, onChange, className }: DateRangeFieldProps) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm hover:bg-muted/60",
            className,
          )}
        >
          <CalendarDays className="h-4 w-4 shrink-0 text-primary" />
          <span className={cn("truncate", !value?.from && "text-muted-foreground")}>
            {value?.from && value?.to
              ? formatDateRange(value.from, value.to)
              : "Check-in — Check-out"}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="range"
          selected={value}
          onSelect={onChange}
          numberOfMonths={2}
          disabled={{ before: new Date() }}
          defaultMonth={value?.from}
        />
      </PopoverContent>
    </Popover>
  );
}
