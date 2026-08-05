import { LogoIcon } from "./logo-icon";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  iconClassName?: string;
  /** "dark" text for light backgrounds (default), "light" for on-color/dark hero sections */
  tone?: "dark" | "light";
}

export function Logo({ className, iconClassName, tone = "dark" }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoIcon className={cn("h-8 w-8 shrink-0", iconClassName)} />
      <span
        className={cn(
          "font-display text-2xl font-extrabold tracking-tight",
          tone === "dark"
            ? "text-foreground"
            : "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]",
        )}
      >
        vovacation
      </span>
    </span>
  );
}
