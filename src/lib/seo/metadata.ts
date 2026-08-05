import type { Metadata } from "next";

/**
 * The app has exactly one URL-addressable locale — the language switcher
 * (src/components/layout/language-selector.tsx) only swaps client-side
 * message dictionaries via localStorage, it never changes the URL or renders
 * a `/es/...`-style path. There are no real alternate-language pages to
 * point hreflang at, so the technically-correct implementation for a
 * single-locale site is a self-referencing "en" tag plus "x-default" — not
 * fabricated alternate-locale URLs that don't exist. If real locale routing
 * is ever added, this is the one place that needs to grow a `languages` map.
 */
export function canonicalAlternates(path: string): Metadata["alternates"] {
  return {
    canonical: path,
    languages: {
      en: path,
      "x-default": path,
    },
  };
}
