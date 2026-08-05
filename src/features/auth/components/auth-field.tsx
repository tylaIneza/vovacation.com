import { forwardRef } from "react";
import { Check, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AuthFieldProps extends Omit<React.ComponentProps<"input">, "placeholder"> {
  label: string;
  icon: LucideIcon;
  error?: string;
  success?: boolean;
  rightSlot?: React.ReactNode;
  containerClassName?: string;
}

export const AuthField = forwardRef<HTMLInputElement, AuthFieldProps>(function AuthField(
  { label, icon: Icon, error, success, rightSlot, containerClassName, className, id, ...props },
  ref,
) {
  return (
    <div className={cn("space-y-1.5", containerClassName)}>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          placeholder=" "
          className={cn(
            "peer h-14 w-full rounded-2xl border bg-white/70 pt-4 pr-3 pb-1 pl-10 text-base text-foreground outline-none transition-all duration-200",
            "border-border/80 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10",
            error && "border-destructive focus:border-destructive focus:ring-destructive/15",
            rightSlot && "pr-10",
            className,
          )}
          aria-invalid={error ? true : undefined}
          {...props}
        />

        <Icon
          className={cn(
            "pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors duration-200",
            "peer-focus:text-primary",
            error && "text-destructive peer-focus:text-destructive",
          )}
        />

        <label
          htmlFor={id}
          className={cn(
            "pointer-events-none absolute left-10 origin-left text-muted-foreground transition-all duration-200",
            "top-1/2 -translate-y-1/2 text-base",
            "peer-focus:top-2.5 peer-focus:translate-y-0 peer-focus:text-xs peer-focus:font-medium peer-focus:text-primary",
            "peer-[:not(:placeholder-shown)]:top-2.5 peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:font-medium",
            error && "peer-focus:text-destructive",
          )}
        >
          {label}
        </label>

        {success && !error ? (
          <Check className="absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-green-500" />
        ) : rightSlot ? (
          <div className="absolute top-1/2 right-3 -translate-y-1/2">{rightSlot}</div>
        ) : null}
      </div>
      {error ? <p className="pl-1 text-xs text-destructive">{error}</p> : null}
    </div>
  );
});
