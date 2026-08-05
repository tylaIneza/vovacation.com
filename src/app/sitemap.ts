import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { publiclyBookableFilter } from "@/lib/property-visibility";
import { siteConfig } from "@/config/site";

// ISR — new/changed properties, deals, experiences, and destinations show
// up within an hour without needing a per-request DB query on every
// crawler hit.
export const revalidate = 3600;

const STATIC_ROUTES = ["", "/search", "/deals", "/experiences", "/destinations", "/about", "/contact"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [properties, deals, experiences, destinations] = await Promise.all([
    prisma.property
      .findMany({
        where: { status: "APPROVED", deletedAt: null, ...publiclyBookableFilter() },
        select: {
          slug: true,
          updatedAt: true,
          images: { orderBy: { order: "asc" }, take: 5, select: { url: true } },
        },
      })
      .catch(() => []),
    prisma.deal
      .findMany({ where: { active: true }, select: { slug: true, updatedAt: true, image: true } })
      .catch(() => []),
    prisma.experience
      .findMany({
        where: { active: true, deletedAt: null },
        select: {
          slug: true,
          updatedAt: true,
          image: true,
          images: { orderBy: { order: "asc" }, take: 5, select: { url: true } },
        },
      })
      .catch(() => []),
    prisma.destination.findMany({ select: { slug: true, updatedAt: true, image: true } }).catch(() => []),
  ]);

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: `${siteConfig.url}${path}`,
    changeFrequency: "daily",
    priority: path === "" ? 1 : 0.7,
  }));

  const propertyEntries: MetadataRoute.Sitemap = properties.map((property) => ({
    url: `${siteConfig.url}/hotel/${property.slug}`,
    lastModified: property.updatedAt,
    changeFrequency: "daily",
    priority: 0.9,
    images: property.images.map((image) => image.url),
  }));

  const dealEntries: MetadataRoute.Sitemap = deals.map((deal) => ({
    url: `${siteConfig.url}/deals/${deal.slug}`,
    lastModified: deal.updatedAt,
    changeFrequency: "daily",
    priority: 0.6,
    images: deal.image ? [deal.image] : undefined,
  }));

  const experienceEntries: MetadataRoute.Sitemap = experiences.map((experience) => ({
    url: `${siteConfig.url}/experiences/${experience.slug}`,
    lastModified: experience.updatedAt,
    changeFrequency: "weekly",
    priority: 0.6,
    images:
      experience.images.length > 0
        ? experience.images.map((image) => image.url)
        : experience.image
          ? [experience.image]
          : undefined,
  }));

  const destinationEntries: MetadataRoute.Sitemap = destinations.map((destination) => ({
    url: `${siteConfig.url}/destinations/${destination.slug}`,
    lastModified: destination.updatedAt,
    changeFrequency: "weekly",
    priority: 0.7,
    images: destination.image ? [destination.image] : undefined,
  }));

  return [...staticEntries, ...propertyEntries, ...dealEntries, ...experienceEntries, ...destinationEntries];
}
