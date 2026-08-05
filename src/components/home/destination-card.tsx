import Image from "next/image";
import Link from "next/link";

interface DestinationCardProps {
  title: string;
  countryName: string;
  image: string | null;
  propertyCount: number;
  slug: string;
  /** Set on the first card of the homepage's destination grid — the likely actual LCP element, just below the hero — so it preloads instead of lazy-loading like the rest. */
  priority?: boolean;
}

export function DestinationCard({
  title,
  countryName,
  image,
  propertyCount,
  slug,
  priority,
}: DestinationCardProps) {
  return (
    <Link
      href={`/destinations/${slug}`}
      className="group relative block h-56 overflow-hidden rounded-xl bg-muted"
    >
      {image ? (
        <Image
          src={image}
          alt={title}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          priority={priority}
          loading={priority ? undefined : "lazy"}
        />
      ) : (
        <div className="h-full w-full bg-gradient-to-br from-primary-200 to-green-200" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        <p className="font-display text-lg font-semibold">{title}</p>
        <p className="text-sm text-white/80">
          {countryName} · {propertyCount} stay{propertyCount === 1 ? "" : "s"}
        </p>
      </div>
    </Link>
  );
}
