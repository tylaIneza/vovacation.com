import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchPaginationProps {
  currentPage: number;
  totalPages: number;
  searchParams: Record<string, string | string[] | undefined>;
}

function buildPageHref(searchParams: Record<string, string | string[] | undefined>, page: number) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === "page" || value === undefined) continue;
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/search?${query}` : "/search";
}

/** Real page links (not just a "Page X of Y" label) — Prev/Next plus a
 * trimmed page list (current ± 2, first, last), each an actual `<Link>` so
 * crawlers can reach every result page without editing the URL by hand. */
export function SearchPagination({ currentPage, totalPages, searchParams }: SearchPaginationProps) {
  if (totalPages <= 1) return null;

  const pageSet = new Set<number>([1, totalPages]);
  for (let page = currentPage - 2; page <= currentPage + 2; page++) {
    if (page >= 1 && page <= totalPages) pageSet.add(page);
  }
  const pages = Array.from(pageSet).sort((a, b) => a - b);

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1 pt-4">
      <Link
        href={buildPageHref(searchParams, currentPage - 1)}
        aria-disabled={currentPage <= 1}
        rel="prev"
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-lg border border-border text-sm hover:bg-muted",
          currentPage <= 1 && "pointer-events-none opacity-40",
        )}
      >
        <ChevronLeft className="h-4 w-4" />
        <span className="sr-only">Previous page</span>
      </Link>

      {pages.map((page, index) => {
        const previousPage = pages[index - 1];
        const showEllipsis = previousPage !== undefined && page - previousPage > 1;
        return (
          <span key={page} className="flex items-center gap-1">
            {showEllipsis ? <span className="px-1 text-sm text-muted-foreground">…</span> : null}
            <Link
              href={buildPageHref(searchParams, page)}
              aria-current={page === currentPage ? "page" : undefined}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg border text-sm",
                page === currentPage
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border hover:bg-muted",
              )}
            >
              {page}
            </Link>
          </span>
        );
      })}

      <Link
        href={buildPageHref(searchParams, currentPage + 1)}
        aria-disabled={currentPage >= totalPages}
        rel="next"
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-lg border border-border text-sm hover:bg-muted",
          currentPage >= totalPages && "pointer-events-none opacity-40",
        )}
      >
        <ChevronRight className="h-4 w-4" />
        <span className="sr-only">Next page</span>
      </Link>
    </nav>
  );
}
