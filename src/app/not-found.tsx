import Link from "next/link";
import { Compass, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { getPopularDestinations } from "@/services/destination.service";

// This is the root-level fallback Next uses for genuinely unmatched URLs
// (not just notFound() calls from within a page already inside a route
// group's layout), so it can't rely on (marketing)/layout.tsx wrapping it —
// same reasoning as global-error.tsx. Rendering Header/Footer directly here
// keeps a random bad URL branded instead of dropping to bare content.
//
// No metadata/robots override needed — Next serves this with a real 404
// HTTP status automatically, which already tells crawlers not to index it.
export default async function NotFound() {
  const destinations = await getPopularDestinations(6).catch(() => []);

  return (
    <>
      <Header />
      <main className="flex-1">
        <div className="mx-auto flex min-h-[70vh] w-full max-w-2xl flex-col items-center justify-center gap-6 px-4 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary">
            <Compass className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold sm:text-3xl">This page has moved on without you</h1>
            <p className="mt-2 max-w-md text-muted-foreground">
              The page you&apos;re looking for doesn&apos;t exist, or the listing may have been removed.
              Let&apos;s get you back on track.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/">Go home</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="gap-2">
              <Link href="/search">
                <Search className="h-4 w-4" />
                Search stays
              </Link>
            </Button>
          </div>

          {destinations.length > 0 ? (
            <div className="mt-6 w-full">
              <p className="text-sm font-medium text-muted-foreground">Or explore a popular destination</p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                {destinations.map((destination) => (
                  <Link
                    key={destination.id}
                    href={`/destinations/${destination.slug}`}
                    className="rounded-full border border-border px-4 py-1.5 text-sm font-medium hover:border-primary-300 hover:text-primary"
                  >
                    {destination.title}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </main>
      <Footer />
    </>
  );
}
