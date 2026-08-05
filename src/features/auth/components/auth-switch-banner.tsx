import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface AuthSwitchBannerProps {
  href: string;
  icon: LucideIcon;
  prompt: string;
  action: string;
  /** "light" for use on the dark/gradient branded panel, "default" for plain backgrounds. */
  tone?: "light" | "default";
  className?: string;
}

export function AuthSwitchBanner({
  href,
  icon: Icon,
  prompt,
  action,
  tone = "default",
  className,
}: AuthSwitchBannerProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-2 border px-4 py-2 text-sm transition-colors",
        tone === "light"
          ? "rounded-full border-white/25 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20"
          : "rounded-xl border-primary-100 bg-primary-50 text-primary-800 hover:bg-primary-100",
        className,
      )}
    >
      <Icon className={cn("h-4 w-4 shrink-0", tone === "light" ? "text-gold-300" : "text-primary-600")} />
      <span>
        {prompt} <span className="font-semibold group-hover:underline">{action}</span>
      </span>
      <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
