import { cn } from "@/lib/utils";

interface BubbleConfig {
  id: number;
  top: string;
  left?: string;
  right?: string;
  size: number;
  color: string;
  duration: string;
  delay: string;
  driftX: string;
  driftY: string;
  hideOnMobile?: boolean;
}

// Sky blue dominates (Rwanda's flag primary), with gold and green as
// gentle accents — abstracted into floating particles, not a literal flag.
const bubbles: BubbleConfig[] = [
  { id: 1, top: "14%", left: "6%", size: 64, color: "bg-primary-100/40", duration: "12s", delay: "0s", driftX: "12px", driftY: "-48px" },
  { id: 2, top: "68%", left: "10%", size: 28, color: "bg-gold-300/50", duration: "8s", delay: "0.6s", driftX: "-10px", driftY: "-30px" },
  { id: 3, top: "40%", left: "18%", size: 16, color: "bg-white/50", duration: "7s", delay: "1.4s", driftX: "8px", driftY: "-24px", hideOnMobile: true },
  { id: 4, top: "20%", right: "10%", size: 80, color: "bg-primary-200/30", duration: "13s", delay: "0.3s", driftX: "-14px", driftY: "-52px" },
  { id: 5, top: "76%", right: "16%", size: 36, color: "bg-green-300/40", duration: "9s", delay: "1s", driftX: "10px", driftY: "-34px" },
  { id: 6, top: "8%", left: "42%", size: 20, color: "bg-gold-200/50", duration: "8.5s", delay: "2s", driftX: "-8px", driftY: "-28px", hideOnMobile: true },
  { id: 7, top: "54%", left: "48%", size: 14, color: "bg-white/40", duration: "6.5s", delay: "0.8s", driftX: "6px", driftY: "-20px", hideOnMobile: true },
  { id: 8, top: "30%", right: "32%", size: 24, color: "bg-green-200/40", duration: "10s", delay: "1.6s", driftX: "-6px", driftY: "-30px", hideOnMobile: true },
  { id: 9, top: "84%", left: "30%", size: 44, color: "bg-primary-100/35", duration: "11s", delay: "0.5s", driftX: "12px", driftY: "-40px" },
  { id: 10, top: "6%", right: "24%", size: 18, color: "bg-white/45", duration: "7.5s", delay: "1.2s", driftX: "-8px", driftY: "-26px", hideOnMobile: true },
];

export function HeroBubbles() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {bubbles.map((bubble) => (
        <span
          key={bubble.id}
          className={cn(
            "animate-float-bubble absolute rounded-full blur-[1px]",
            bubble.color,
            bubble.hideOnMobile && "hidden sm:block",
          )}
          style={
            {
              top: bubble.top,
              left: bubble.left,
              right: bubble.right,
              width: bubble.size,
              height: bubble.size,
              "--bubble-duration": bubble.duration,
              "--bubble-delay": bubble.delay,
              "--bubble-drift-x": bubble.driftX,
              "--bubble-drift-y": bubble.driftY,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
