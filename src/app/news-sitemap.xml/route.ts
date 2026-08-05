/**
 * Google News sitemap (https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap)
 * — future-ready scaffolding, not wired to real content yet. This app has
 * no News/Article content model (no blog, no press releases as structured
 * content — /press is a static marketing page, not a feed), and a News
 * sitemap only accepts articles published within the last 2 days, so an
 * empty-but-valid document is the honest state until that content type
 * exists. Next's typed `sitemap.ts` convention (src/app/sitemap.ts) doesn't
 * support the `news:news` namespace — only its documented `images`/`videos`
 * extensions — so this needs a raw Route Handler instead.
 *
 * To wire this up for real: add an Article/NewsPost model, query items from
 * the last 2 days here, and emit one <url><news:news>...</news:news></url>
 * block per item (publication name, language, publication_date, title).
 */
export const revalidate = 3600;

export async function GET() {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
</urlset>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml" },
  });
}
