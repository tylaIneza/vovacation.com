const LABELS: { key: "cleanliness" | "comfort" | "location" | "facilities" | "staff"; label: string }[] = [
  { key: "cleanliness", label: "Cleanliness" },
  { key: "comfort", label: "Comfort" },
  { key: "location", label: "Location" },
  { key: "facilities", label: "Facilities" },
  { key: "staff", label: "Staff" },
];

interface RatingBreakdownProps {
  breakdown: Record<"cleanliness" | "comfort" | "location" | "facilities" | "staff", number | null>;
}

export function RatingBreakdown({ breakdown }: RatingBreakdownProps) {
  const hasData = LABELS.some(({ key }) => breakdown[key] != null);
  if (!hasData) return null;

  return (
    <div className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
      {LABELS.map(({ key, label }) => {
        const value = breakdown[key];
        if (value == null) return null;
        return (
          <div key={key} className="flex items-center gap-3">
            <span className="w-24 shrink-0 text-sm text-muted-foreground">{label}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${(value / 5) * 100}%` }}
              />
            </div>
            <span className="w-8 text-right text-sm font-medium">{value.toFixed(1)}</span>
          </div>
        );
      })}
    </div>
  );
}
