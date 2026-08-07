import type { Metadata } from "next";
import { SearchX, SlidersHorizontal } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { searchProperties } from "@/services/search.service";
import { getSearchableDestinations } from "@/services/destination.service";
import { parseSearchFilters } from "@/types/search";
import { SearchDestinationBar } from "@/components/search/search-destination-bar";
import { SearchFilters } from "@/components/search/search-filters";
import { SearchSort } from "@/components/search/search-sort";
import { PropertyResultCard } from "@/components/search/property-result-card";
import { SearchMapPlaceholder } from "@/components/search/search-map-placeholder";
import { SearchPagination } from "@/components/search/search-pagination";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { EmptyState } from "@/components/ui/empty-state";
import { canonicalAlternates } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

interface SearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Search accepts many combinable filter/sort/page params, which would each
// mint their own indexable URL with no canonical signal — self-canonicalize
// to just the destination (the one dimension worth a distinct URL) so
// crawlers don't treat every filter/sort/page combination as separate,
// duplicate content.
export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const rawParams = await searchParams;
  const filters = parseSearchFilters(rawParams);
  // Self-canonicalize each page of results to itself (including `page`,
  // not stripped to page 1) — current guidance treats each paginated page
  // as its own indexable, non-duplicate document rather than funnelling
  // signal to page 1 via rel=prev/next, which Google stopped using in 2019.
  const params = new URLSearchParams();
  if (filters.destination) params.set("destination", filters.destination);
  if (filters.page > 1) params.set("page", String(filters.page));
  const canonical = params.size > 0 ? `/search?${params.toString()}` : "/search";
  const pageSuffix = filters.page > 1 ? ` — Page ${filters.page}` : "";

  return filters.destination
    ? {
        title: `Stays in ${filters.destination}${pageSuffix}`,
        description: `Compare and book hotels, resorts, and stays in ${filters.destination}.`,
        alternates: canonicalAlternates(canonical),
      }
    : { title: `Search stays${pageSuffix}`, alternates: canonicalAlternates(canonical) };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const rawParams = await searchParams;
  const filters = parseSearchFilters(rawParams);

  const [{ results, total, pageSize }, amenities, searchableDestinations] = await Promise.all([
    searchProperties(filters),
    prisma.amenity.findMany({ orderBy: { name: "asc" }, take: 12 }).catch(() => []),
    getSearchableDestinations(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={filters.destination ? [{ name: `Stays in ${filters.destination}`, path: "/search" }] : [{ name: "Search", path: "/search" }]}
      />
      <div className="mt-4">
        <SearchDestinationBar destinations={searchableDestinations} />
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">
            {filters.destination ? `Stays in ${filters.destination}` : "Search results"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {total} propert{total === 1 ? "y" : "ies"} found
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="gap-2 lg:hidden">
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 overflow-y-auto">
              <SheetTitle>Filters</SheetTitle>
              <div className="mt-6">
                <SearchFilters amenities={amenities} />
              </div>
            </SheetContent>
          </Sheet>
          <SearchSort />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr_320px]">
        <aside className="hidden lg:block">
          <SearchFilters amenities={amenities} />
        </aside>

        <div className="space-y-4">
          {results.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No stays match your filters"
              description="Try widening your search, or clear your filters to see everything available."
              action={{ label: "Clear filters", href: "/search" }}
              className="p-12"
            />
          ) : (
            results.map((property, index) => (
              <PropertyResultCard key={property.id} {...property} priority={index === 0} />
            ))
          )}

          <SearchPagination currentPage={filters.page} totalPages={totalPages} searchParams={rawParams} />
        </div>

        <div className="hidden lg:block">
          <SearchMapPlaceholder
            points={results.map((r) => ({
              id: r.id,
              name: r.name,
              latitude: r.latitude,
              longitude: r.longitude,
            }))}
          />
        </div>
      </div>
    </div>
  );
}
