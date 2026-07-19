import { differenceInCalendarDays, format } from "date-fns";

export function formatDateRange(checkIn: Date, checkOut: Date) {
  return `${format(checkIn, "MMM d")} – ${format(checkOut, "MMM d, yyyy")}`;
}

export function nightsBetween(checkIn: Date, checkOut: Date) {
  return Math.max(1, differenceInCalendarDays(checkOut, checkIn));
}
