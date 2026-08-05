import { toJsonLd } from "@/lib/seo/json-ld";

/** Renders one schema.org object as a `<script type="application/ld+json">` block. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(data) }} />;
}
