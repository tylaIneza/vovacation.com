"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { PASSWORD_REQUIREMENTS, getPasswordStrength } from "@/features/auth/lib/password-requirements";

const STRENGTH_META = {
  empty: { label: "", color: "bg-border", filled: 0 },
  weak: { label: "Weak", color: "bg-destructive", filled: 1 },
  fair: { label: "Fair", color: "bg-gold-500", filled: 2 },
  good: { label: "Good", color: "bg-primary-500", filled: 3 },
  strong: { label: "Strong", color: "bg-green-400", filled: 4 },
} as const;

interface PasswordStrengthMeterProps {
  value: string;
  className?: string;
}

export function PasswordStrengthMeter({ value, className }: PasswordStrengthMeterProps) {
  const strength = getPasswordStrength(value);
  const meta = STRENGTH_META[strength];

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-1">
          {[0, 1, 2, 3].map((segment) => (
            <div key={segment} className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
              <motion.div
                className={cn("h-full rounded-full", meta.color)}
                initial={false}
                animate={{ width: segment < meta.filled ? "100%" : "0%" }}
                transition={{ duration: 0.25, ease: "easeOut" }}
              />
            </div>
          ))}
        </div>
        {value ? (
          <span
            className={cn(
              "w-10 text-right text-xs font-medium",
              strength === "weak" && "text-destructive",
              strength === "fair" && "text-gold-600",
              strength === "good" && "text-primary-600",
              strength === "strong" && "text-green-500",
            )}
          >
            {meta.label}
          </span>
        ) : null}
      </div>

      <ul className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
        {PASSWORD_REQUIREMENTS.map((requirement) => {
          const met = requirement.test(value);
          return (
            <li key={requirement.id} className="flex items-center gap-1.5 text-xs">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={met ? "met" : "unmet"}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.15 }}
                  className={cn(
                    "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full",
                    met ? "bg-green-400/20 text-green-500" : "bg-muted text-muted-foreground",
                  )}
                >
                  {met ? <Check className="h-2.5 w-2.5" /> : <X className="h-2.5 w-2.5" />}
                </motion.span>
              </AnimatePresence>
              <span className={cn(met ? "text-foreground" : "text-muted-foreground")}>
                {requirement.label}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
