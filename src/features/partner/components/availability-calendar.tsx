import { addDays, eachDayOfInterval, format, isSameDay, isSameMonth, startOfDay, startOfMonth } from "date-fns";
import { cn } from "@/lib/utils";

interface AvailabilityCalendarProps {
  availability: { date: Date; totalUnits: number; isBlocked: boolean }[];
  bookedRanges: { checkInDate: Date; checkOutDate: Date }[];
  defaultUnits: number;
  daysAhead?: number;
}

type DayStatus = "booked" | "blocked" | "custom" | "open";

const STATUS_STYLES: Record<DayStatus, string> = {
  booked: "bg-primary-600 text-white",
  blocked: "bg-destructive/15 text-destructive",
  custom: "bg-gold-100 text-gold-800",
  open: "bg-muted text-muted-foreground",
};

const STATUS_LABEL: Record<DayStatus, string> = {
  booked: "Booked",
  blocked: "Blocked",
  custom: "Custom units",
  open: "Available",
};

function dayStatus(
  day: Date,
  availability: AvailabilityCalendarProps["availability"],
  bookedRanges: AvailabilityCalendarProps["bookedRanges"],
  defaultUnits: number,
): DayStatus {
  const isBooked = bookedRanges.some((range) => day >= startOfDay(range.checkInDate) && day < startOfDay(range.checkOutDate));
  if (isBooked) return "booked";

  const override = availability.find((a) => isSameDay(a.date, day));
  if (override?.isBlocked) return "blocked";
  if (override && override.totalUnits !== defaultUnits) return "custom";
  return "open";
}

/**
 * Read-only visual — editing still happens through the form above (bulk
 * date-range blocking already existed there). This just makes the result
 * of that form legible at a glance instead of a one-line text summary.
 */
export function AvailabilityCalendar({ availability, bookedRanges, defaultUnits, daysAhead = 60 }: AvailabilityCalendarProps) {
  const today = startOfDay(new Date());
  const days = eachDayOfInterval({ start: today, end: addDays(today, daysAhead - 1) });

  const months = new Map<string, Date[]>();
  for (const day of days) {
    const key = format(startOfMonth(day), "yyyy-MM");
    const list = months.get(key) ?? [];
    list.push(day);
    months.set(key, list);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 text-xs">
        {(Object.keys(STATUS_LABEL) as DayStatus[]).map((status) => (
          <span key={status} className="flex items-center gap-1.5">
            <span className={cn("h-3 w-3 rounded-sm", STATUS_STYLES[status])} />
            {STATUS_LABEL[status]}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {Array.from(months.entries()).map(([key, monthDays]) => (
          <div key={key}>
            <p className="mb-2 text-sm font-medium">{format(monthDays[0], "MMMM yyyy")}</p>
            <div className="grid grid-cols-7 gap-1">
              {monthDays.map((day) => {
                const status = dayStatus(day, availability, bookedRanges, defaultUnits);
                const dimmed = !isSameMonth(day, monthDays[0]);
                return (
                  <div
                    key={day.toISOString()}
                    title={`${format(day, "MMM d")} — ${STATUS_LABEL[status]}`}
                    className={cn(
                      "flex h-7 items-center justify-center rounded text-[11px] font-medium",
                      STATUS_STYLES[status],
                      dimmed && "opacity-40",
                    )}
                  >
                    {format(day, "d")}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
