import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { hash } from "bcryptjs";
import worldCountries from "world-countries";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is not set — check your .env file. Refusing to seed against the placeholder fallback database.",
  );
}

const adapter = new PrismaMariaDb(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

// Mirrors generateReferralCode() in src/services/referral.service.ts —
// duplicated rather than imported so this script stays runnable standalone
// without depending on the app's path aliases resolving outside Next.js.
const REFERRAL_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function generateReferralCode(): string {
  let code = "";
  for (let i = 0; i < 8; i++) code += REFERRAL_CODE_ALPHABET[Math.floor(Math.random() * REFERRAL_CODE_ALPHABET.length)];
  return `VOVA${code}`;
}

// Verified to actually exist in Cloudinary's public "demo" account — the
// account's asset list isn't documented, so each of these was individually
// checked with a HEAD request rather than assumed.
const CLOUDINARY_DEMO = "https://res.cloudinary.com/demo/image/upload";
const IMG_LANDSCAPE = `${CLOUDINARY_DEMO}/landscape`;
const IMG_MOUNTAIN = `${CLOUDINARY_DEMO}/mountain`;
const IMG_BEACH = `${CLOUDINARY_DEMO}/beach`;
const IMG_WATERFALL = `${CLOUDINARY_DEMO}/waterfall`;
const IMG_SAMPLE = `${CLOUDINARY_DEMO}/sample`;

const AMENITIES = [
  { name: "Free Wi-Fi", icon: "wifi" },
  { name: "Swimming pool", icon: "waves" },
  { name: "Spa", icon: "sparkles" },
  { name: "Breakfast included", icon: "coffee" },
  { name: "Airport shuttle", icon: "car" },
  { name: "Fitness center", icon: "dumbbell" },
  { name: "Free parking", icon: "square-parking" },
  { name: "Pet friendly", icon: "paw-print" },
  { name: "Restaurant", icon: "utensils" },
  { name: "Air conditioning", icon: "snowflake" },
];

// Every UN-member sovereign state (194) — excludes dependent territories like
// Bermuda or uninhabited ones like Bouvet Island, which don't make sense as a
// "country of residence" choice on the registration forms.
const COUNTRIES = worldCountries
  .filter((country) => country.independent)
  .map((country) => ({ name: country.name.common, code: country.cca2, flag: country.flag }))
  .sort((a, b) => a.name.localeCompare(b.name));

const CITIES = [
  { countryCode: "RW", name: "Kigali", latitude: -1.9441, longitude: 30.0619 },
  { countryCode: "ZA", name: "Cape Town", latitude: -33.9249, longitude: 18.4241 },
  { countryCode: "TZ", name: "Zanzibar City", latitude: -6.1659, longitude: 39.2026 },
  { countryCode: "MA", name: "Marrakech", latitude: 31.6295, longitude: -7.9811 },
  { countryCode: "AE", name: "Dubai", latitude: 25.2048, longitude: 55.2708 },
];

const DESTINATIONS = [
  {
    citySlug: "Kigali",
    title: "Kigali",
    slug: "kigali",
    description: "Rwanda's green, modern capital — boutique stays and rooftop skyline views.",
    image: IMG_LANDSCAPE,
    featured: true,
  },
  {
    citySlug: "Cape Town",
    title: "Cape Town",
    slug: "cape-town",
    description: "Oceanfront resorts beneath Table Mountain.",
    image: IMG_MOUNTAIN,
    featured: true,
  },
  {
    citySlug: "Zanzibar City",
    title: "Zanzibar",
    slug: "zanzibar",
    description: "Turquoise water bungalows on the Swahili coast.",
    image: IMG_BEACH,
    featured: true,
  },
  {
    citySlug: "Marrakech",
    title: "Marrakech",
    slug: "marrakech",
    description: "Riad apartments in the heart of the historic Medina.",
    image: IMG_LANDSCAPE,
    featured: false,
  },
  {
    citySlug: "Dubai",
    title: "Dubai",
    slug: "dubai",
    description: "Luxury towers and desert escapes on the Gulf.",
    image: IMG_SAMPLE,
    featured: false,
  },
];

const PROPERTIES: Array<{
  name: string;
  slug: string;
  propertyType: "HOTEL" | "RESORT" | "APARTMENT" | "VILLA" | "GUEST_HOUSE" | "HOLIDAY_HOME";
  citySlug: string;
  starRating: number;
  featured: boolean;
  description: string;
  image: string;
  rooms: {
    name: string;
    pricePerNight: number;
    maxGuests: number;
    beds: number;
    bathroomCount: number;
    freeCancellation: boolean;
  }[];
}> = [
  {
    name: "Kigali Heights Hotel",
    slug: "kigali-heights-hotel",
    propertyType: "HOTEL",
    citySlug: "Kigali",
    starRating: 5,
    featured: true,
    description: "A landmark hotel in the heart of Kigali with skyline views and a rooftop pool.",
    image: IMG_LANDSCAPE,
    rooms: [
      { name: "Deluxe King Room", pricePerNight: 180, maxGuests: 3, beds: 1, bathroomCount: 1, freeCancellation: true },
      { name: "Executive Suite", pricePerNight: 320, maxGuests: 5, beds: 2, bathroomCount: 2, freeCancellation: true },
    ],
  },
  {
    name: "Volcanoes Boutique Villa",
    slug: "volcanoes-boutique-villa",
    propertyType: "VILLA",
    citySlug: "Kigali",
    starRating: 4,
    featured: false,
    description: "A private villa retreat surrounded by lush gardens, minutes from the city.",
    image: IMG_WATERFALL,
    rooms: [
      { name: "Garden Villa", pricePerNight: 240, maxGuests: 6, beds: 3, bathroomCount: 2, freeCancellation: true },
    ],
  },
  {
    name: "Table Bay Waterfront Resort",
    slug: "table-bay-waterfront-resort",
    propertyType: "RESORT",
    citySlug: "Cape Town",
    starRating: 5,
    featured: true,
    description: "Oceanfront resort with direct beach access and panoramic mountain views.",
    image: IMG_MOUNTAIN,
    rooms: [
      { name: "Ocean View Room", pricePerNight: 210, maxGuests: 3, beds: 1, bathroomCount: 1, freeCancellation: true },
      { name: "Presidential Suite", pricePerNight: 560, maxGuests: 6, beds: 2, bathroomCount: 2, freeCancellation: false },
    ],
  },
  {
    name: "Camps Bay Guest House",
    slug: "camps-bay-guest-house",
    propertyType: "GUEST_HOUSE",
    citySlug: "Cape Town",
    starRating: 3,
    featured: false,
    description: "A cozy, family-run guest house steps from the beach.",
    image: IMG_BEACH,
    rooms: [
      { name: "Standard Double", pricePerNight: 95, maxGuests: 2, beds: 1, bathroomCount: 1, freeCancellation: true },
    ],
  },
  {
    name: "Zanzibar Beach Bungalows",
    slug: "zanzibar-beach-bungalows",
    propertyType: "HOLIDAY_HOME",
    citySlug: "Zanzibar City",
    starRating: 4,
    featured: true,
    description: "Thatched-roof bungalows steps from turquoise waters.",
    image: IMG_BEACH,
    rooms: [
      { name: "Beachfront Bungalow", pricePerNight: 140, maxGuests: 4, beds: 2, bathroomCount: 1, freeCancellation: true },
    ],
  },
  {
    name: "Medina Riad Apartments",
    slug: "medina-riad-apartments",
    propertyType: "APARTMENT",
    citySlug: "Marrakech",
    starRating: 4,
    featured: false,
    description: "Traditional riad-style apartments in the historic Medina.",
    image: IMG_LANDSCAPE,
    rooms: [
      { name: "One-Bedroom Apartment", pricePerNight: 110, maxGuests: 4, beds: 1, bathroomCount: 1, freeCancellation: true },
    ],
  },
  {
    name: "Burj Gate Luxury Suites",
    slug: "burj-gate-luxury-suites",
    propertyType: "APARTMENT",
    citySlug: "Dubai",
    starRating: 5,
    featured: true,
    description: "Skyline-view serviced apartments in downtown Dubai.",
    image: IMG_SAMPLE,
    rooms: [
      { name: "One-Bedroom Suite", pricePerNight: 260, maxGuests: 3, beds: 1, bathroomCount: 1, freeCancellation: true },
      { name: "Two-Bedroom Suite", pricePerNight: 420, maxGuests: 5, beds: 2, bathroomCount: 2, freeCancellation: true },
    ],
  },
];

// Mirrors the Permission enum in schema.prisma — kept as a plain literal
// here rather than imported, since this script runs standalone via `tsx`.
const ALL_PERMISSIONS = [
  "MANAGE_USERS", "MANAGE_ADMINS", "MANAGE_PROPERTIES", "APPROVE_PROPERTIES",
  "MANAGE_BOOKINGS", "MANAGE_PAYMENTS", "MANAGE_REFUNDS", "MANAGE_COMMISSIONS",
  "MANAGE_PAYOUTS", "MANAGE_REVIEWS", "MANAGE_DESTINATIONS", "MANAGE_CONTENT",
  "MANAGE_PROMOTIONS", "MANAGE_SEO", "MANAGE_SUPPORT", "VIEW_ANALYTICS",
  "MANAGE_SETTINGS", "VIEW_AUDIT_LOGS",
] as const;

/**
 * Idempotent Super Admin bootstrap (spec: never hardcode a real password,
 * never create duplicates on re-run):
 *   1. If a SUPER_ADMIN already exists, do nothing.
 *   2. Else if SUPER_ADMIN_EMAIL/SUPER_ADMIN_PASSWORD are set, create that account.
 *   3. Else promote the demo admin@vovacation.com account (keeps the
 *      credentials already documented in the README working).
 */
async function ensureSuperAdmin() {
  const existing = await prisma.user.findFirst({ where: { role: "SUPER_ADMIN" } });
  if (existing) {
    console.info(`Super Admin already exists (${existing.email}) — skipping bootstrap.`);
    return existing;
  }

  if (process.env.SUPER_ADMIN_EMAIL && process.env.SUPER_ADMIN_PASSWORD) {
    const passwordHash = await hash(process.env.SUPER_ADMIN_PASSWORD, 12);
    const [firstName, ...rest] = (process.env.SUPER_ADMIN_NAME ?? "Super Admin").split(" ");
    const superAdmin = await prisma.user.upsert({
      where: { email: process.env.SUPER_ADMIN_EMAIL },
      update: { passwordHash, role: "SUPER_ADMIN", emailVerified: new Date() },
      create: {
        firstName: firstName || "Super",
        lastName: rest.join(" ") || "Admin",
        email: process.env.SUPER_ADMIN_EMAIL,
        passwordHash,
        role: "SUPER_ADMIN",
        emailVerified: new Date(),
        referralCode: generateReferralCode(),
      },
    });
    console.info(`Bootstrapped Super Admin from SUPER_ADMIN_EMAIL: ${superAdmin.email}`);
    return superAdmin;
  }

  console.info(
    "No SUPER_ADMIN_EMAIL/SUPER_ADMIN_PASSWORD set — promoting the demo admin account to Super Admin.",
  );
  const adminPasswordHash = await hash("Admin123!", 12);
  return prisma.user.upsert({
    where: { email: "admin@vovacation.com" },
    update: { passwordHash: adminPasswordHash, role: "SUPER_ADMIN", emailVerified: new Date() },
    create: {
      firstName: "VOVACATION",
      lastName: "Admin",
      email: "admin@vovacation.com",
      passwordHash: adminPasswordHash,
      role: "SUPER_ADMIN",
      emailVerified: new Date(),
      referralCode: generateReferralCode(),
    },
  });
}

async function main() {
  const admin = await ensureSuperAdmin();

  // Safety net: any pre-existing ADMIN-role user with no permissions yet
  // (e.g. created before this migration) keeps working as before.
  const adminsNeedingBackfill = await prisma.user.findMany({
    where: { role: "ADMIN", permissions: { none: {} } },
  });
  for (const adminUser of adminsNeedingBackfill) {
    await prisma.adminPermission.createMany({
      data: ALL_PERMISSIONS.map((permission) => ({
        userId: adminUser.id,
        permission,
        grantedById: admin.id,
      })),
      skipDuplicates: true,
    });
    console.info(`Backfilled full permissions for existing admin ${adminUser.email}`);
  }

  const demoPasswordHash = await hash("Traveler123!", 12);
  const traveler = await prisma.user.upsert({
    where: { email: "traveler@vovacation.com" },
    update: { passwordHash: demoPasswordHash, emailVerified: new Date() },
    create: {
      firstName: "Demo",
      lastName: "Traveler",
      email: "traveler@vovacation.com",
      passwordHash: demoPasswordHash,
      role: "CUSTOMER",
      emailVerified: new Date(),
      referralCode: generateReferralCode(),
      profile: {
        create: { nationality: "Rwandan", preferredLanguage: "en", preferredCurrency: "USD" },
      },
    },
  });

  const amenities = await Promise.all(
    AMENITIES.map((amenity) =>
      prisma.amenity.upsert({ where: { name: amenity.name }, update: {}, create: amenity }),
    ),
  );

  const countryByCode = new Map<string, string>();
  for (const country of COUNTRIES) {
    const record = await prisma.country.upsert({
      where: { code: country.code },
      update: {},
      create: country,
    });
    countryByCode.set(country.code, record.id);
  }

  const cityByName = new Map<string, string>();
  for (const city of CITIES) {
    const countryId = countryByCode.get(city.countryCode);
    if (!countryId) continue;
    const record = await prisma.city.upsert({
      where: { countryId_name: { countryId, name: city.name } },
      update: {},
      create: {
        countryId,
        name: city.name,
        latitude: city.latitude,
        longitude: city.longitude,
      },
    });
    cityByName.set(city.name, record.id);
  }

  for (const destination of DESTINATIONS) {
    const cityId = cityByName.get(destination.citySlug);
    if (!cityId) continue;
    await prisma.destination.upsert({
      where: { slug: destination.slug },
      update: {
        cityId,
        title: destination.title,
        description: destination.description,
        image: destination.image,
        featured: destination.featured,
      },
      create: {
        cityId,
        title: destination.title,
        slug: destination.slug,
        description: destination.description,
        image: destination.image,
        featured: destination.featured,
      },
    });
  }

  for (const property of PROPERTIES) {
    const cityId = cityByName.get(property.citySlug);
    if (!cityId) continue;
    const city = await prisma.city.findUniqueOrThrow({ where: { id: cityId } });

    const propertyData = {
      ownerId: admin.id,
      name: property.name,
      slug: property.slug,
      propertyType: property.propertyType,
      description: property.description,
      countryId: city.countryId,
      cityId,
      starRating: property.starRating,
      status: "APPROVED" as const,
      featured: property.featured,
    };

    const record = await prisma.property.upsert({
      where: { slug: property.slug },
      update: propertyData,
      create: {
        ...propertyData,
        latitude: city.latitude != null ? city.latitude + (Math.random() - 0.5) * 0.05 : null,
        longitude: city.longitude != null ? city.longitude + (Math.random() - 0.5) * 0.05 : null,
      },
    });

    // Images are pure display data with nothing else referencing them by id —
    // sync by replacing rather than trying to diff.
    await prisma.propertyImage.deleteMany({ where: { propertyId: record.id } });
    await prisma.propertyImage.create({
      data: { propertyId: record.id, url: property.image, altText: property.name, order: 0, isCover: true },
    });

    // Rooms can be referenced by existing bookings, so upsert by
    // (propertyId, name) instead of delete+recreate.
    for (const room of property.rooms) {
      const roomData = {
        pricePerNight: room.pricePerNight,
        maxGuests: room.maxGuests,
        beds: room.beds,
        bathroomCount: room.bathroomCount,
        freeCancellation: room.freeCancellation,
        currency: "USD",
      };
      const existingRoom = await prisma.room.findFirst({
        where: { propertyId: record.id, name: room.name },
      });
      if (existingRoom) {
        await prisma.room.update({ where: { id: existingRoom.id }, data: roomData });
      } else {
        await prisma.room.create({ data: { propertyId: record.id, name: room.name, ...roomData } });
      }
    }

    await prisma.propertyAmenity.createMany({
      data: amenities.slice(0, 6).map((amenity) => ({ propertyId: record.id, amenityId: amenity.id })),
      skipDuplicates: true,
    });

    // Reviews have no natural unique key for this demo pair (a real user can
    // review the same property from multiple separate bookings), so guard
    // against re-seed duplication with an explicit existence check instead.
    const baseRating = property.starRating >= 4 ? 5 : 4;
    interface SeedReviewFields {
      rating: number;
      cleanliness: number;
      comfort: number;
      location: number;
      facilities: number;
      staff: number;
      title: string;
      comment: string;
      approved: boolean;
    }
    const seedReview = async (userId: string, data: SeedReviewFields) => {
      const existing = await prisma.review.findFirst({
        where: { userId, propertyId: record.id, bookingId: null },
      });
      if (existing) return;
      await prisma.review.create({ data: { userId, propertyId: record.id, ...data } });
    };

    await seedReview(admin.id, {
      rating: baseRating,
      cleanliness: baseRating,
      comfort: baseRating,
      location: Math.min(5, baseRating + 1),
      facilities: baseRating - 1,
      staff: baseRating,
      title: "Wonderful stay",
      comment: "Clean, comfortable, and the staff went above and beyond.",
      approved: true,
    });
    await seedReview(traveler.id, {
      rating: baseRating - 1,
      cleanliness: baseRating,
      comfort: baseRating - 1,
      location: baseRating,
      facilities: baseRating - 1,
      staff: baseRating,
      title: "Great value for the location",
      comment: "Would book again — close to everything we wanted to see.",
      approved: true,
    });

    console.info(`Seeded property: ${record.name}`);
  }

  // Demo booking history for the traveler account so the dashboard has
  // real content to show (bookings, a reviewable past stay, a notification).
  const kigaliHeights = await prisma.property.findUnique({
    where: { slug: "kigali-heights-hotel" },
    include: { rooms: { orderBy: { pricePerNight: "asc" }, take: 1 } },
  });
  const tableBay = await prisma.property.findUnique({ where: { slug: "table-bay-waterfront-resort" } });

  if (kigaliHeights?.rooms[0]) {
    const room = kigaliHeights.rooms[0];
    const upcoming = await prisma.booking.upsert({
      where: { bookingNumber: "VOV-DEMO-UPCOMING" },
      update: {},
      create: {
        bookingNumber: "VOV-DEMO-UPCOMING",
        userId: traveler.id,
        propertyId: kigaliHeights.id,
        roomId: room.id,
        checkInDate: new Date(Date.now() + 10 * 86_400_000),
        checkOutDate: new Date(Date.now() + 12 * 86_400_000),
        adults: 2,
        children: 0,
        totalAmount: room.pricePerNight.toNumber() * 2,
        currency: room.currency,
        status: "CONFIRMED",
      },
    });
    await prisma.payment.upsert({
      where: { bookingId: upcoming.id },
      update: {},
      create: {
        bookingId: upcoming.id,
        userId: traveler.id,
        amount: upcoming.totalAmount,
        currency: upcoming.currency,
        provider: "stripe",
        status: "SUCCESS",
        paidAt: new Date(),
      },
    });

    const past = await prisma.booking.upsert({
      where: { bookingNumber: "VOV-DEMO-PAST" },
      update: {},
      create: {
        bookingNumber: "VOV-DEMO-PAST",
        userId: traveler.id,
        propertyId: kigaliHeights.id,
        roomId: room.id,
        checkInDate: new Date(Date.now() - 30 * 86_400_000),
        checkOutDate: new Date(Date.now() - 27 * 86_400_000),
        adults: 1,
        children: 0,
        totalAmount: room.pricePerNight.toNumber() * 3,
        currency: room.currency,
        status: "CONFIRMED",
      },
    });
    await prisma.payment.upsert({
      where: { bookingId: past.id },
      update: {},
      create: {
        bookingId: past.id,
        userId: traveler.id,
        amount: past.totalAmount,
        currency: past.currency,
        provider: "stripe",
        status: "SUCCESS",
        paidAt: new Date(Date.now() - 30 * 86_400_000),
      },
    });

    const seedNotification = async (title: string, message: string, read = false) => {
      const existing = await prisma.notification.findFirst({ where: { userId: traveler.id, title } });
      if (existing) return;
      await prisma.notification.create({ data: { userId: traveler.id, title, message, read } });
    };
    await seedNotification(
      "Booking confirmed",
      `Your stay at ${kigaliHeights.name} (${upcoming.bookingNumber}) is confirmed.`,
    );
    await seedNotification(
      "Weekend deal in Kigali",
      "Save 15% on stays this weekend — book before Sunday.",
      true,
    );
  }

  if (tableBay) {
    await prisma.wishlist.upsert({
      where: { userId_propertyId: { userId: traveler.id, propertyId: tableBay.id } },
      update: {},
      create: { userId: traveler.id, propertyId: tableBay.id },
    });
  }

  await prisma.coupon.upsert({
    where: { code: "WELCOME10" },
    update: {},
    create: {
      code: "WELCOME10",
      discountType: "PERCENTAGE",
      value: 10,
      active: true,
    },
  });

  await prisma.adminLog.create({
    data: {
      adminId: admin.id,
      action: "SEED_DATABASE",
      description: "Seeded initial destinations, properties, rooms, and demo accounts.",
    },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
