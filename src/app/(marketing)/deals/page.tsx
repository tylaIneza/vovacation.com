import type { Metadata } from "next";
import { Suspense } from "react";
import { getActiveDeals } from "@/services/deal.service";
import { DealsGrid } from "@/components/deals/deals-grid";
import { canonicalAlternates } from "@/lib/seo/metadata";

export const metadata: Metadata = {
  title: "Deals",
  description: "Limited-time discounts on hotels, resorts, and stays across VOVACATION.",
  alternates: canonicalAlternates("/deals"),
};
// ISR — no searchParams read here (category filtering moved client-side
// into DealsGrid via useSearchParams, which doesn't force dynamic
// rendering the way reading the page's own `searchParams` prop does — see
// deals-grid.tsx). admin/deal.actions.ts revalidatePaths this on write.
export const revalidate = 600;

export default async function DealsPage() {
  const allDeals = await getActiveDeals();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* useSearchParams requires a Suspense boundary; this resolves on
          the client immediately from the already-loaded URL, not a real
          async wait. */}
      <Suspense>
        <DealsGrid allDeals={allDeals} />
      </Suspense>
    </div>
  );
}
