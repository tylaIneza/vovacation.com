import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: { label: string; href: string };
  className?: string;
  /** false for use inside a table cell — the table's own border already
   * frames it, so the dashed box would just nest boxes. */
  bordered?: boolean;
}

/** Shared empty-state treatment — replaces the bare centered-text pattern
 * that was duplicated (in wording and in a couple of cases in a locally
 * defined component) across every list page. */
export function EmptyState({ icon: Icon, title, description, action, className, bordered = true }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 py-14 text-center",
        bordered && "rounded-xl border border-dashed border-border",
        className,
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <div>
        <p className="font-display text-base font-semibold text-foreground">{title}</p>
        {description ? <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action ? (
        <Button asChild size="sm" className="mt-1">
          <Link href={action.href}>{action.label}</Link>
        </Button>
      ) : null}
    </div>
  );
}
