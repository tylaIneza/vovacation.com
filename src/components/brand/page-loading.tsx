import { LogoLoading } from "@/components/brand/logo-loading";

/** Shared body for route-level loading.tsx files that don't warrant a bespoke skeleton — see search/loading.tsx and hotel/[slug]/loading.tsx for the pages that do. */
export function PageLoading() {
  return (
    <div className="flex min-h-[50vh] w-full items-center justify-center">
      <LogoLoading className="h-14 w-14" />
    </div>
  );
}
