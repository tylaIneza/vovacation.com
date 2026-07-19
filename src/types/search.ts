export type SortOption =
  | "recommended"
  | "price_low"
  | "rating_high"
  | "most_reviewed"
  | "distance";

export const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "price_low", label: "Lowest price" },
  { value: "rating_high", label: "Highest rating" },
  { value: "most_reviewed", label: "Most reviewed" },
  { value: "distance", label: "Distance" },
];

export const PROPERTY_TYPES = [
  { value: "HOTEL", label: "Hotel" },
  { value: "RESORT", label: "Resort" },
  { value: "APARTMENT", label: "Apartment" },
  { value: "VILLA", label: "Villa" },
  { value: "GUEST_HOUSE", label: "Guest house" },
  { value: "HOLIDAY_HOME", label: "Holiday home" },
] as const;

export const ROOM_FEATURES = [
  { value: "family", label: "Family rooms" },
  { value: "suite", label: "Suites" },
] as const;

export interface SearchFilters {
  destination?: string;
  checkIn?: string;
  checkOut?: string;
  adults: number;
  children: number;
  rooms: number;
  minPrice?: number;
  maxPrice?: number;
  minStarRating?: number;
  propertyTypes: string[];
  amenities: string[];
  freeCancellation: boolean;
  payLater: boolean;
  roomFeatures: string[];
  sort: SortOption;
  page: number;
}

export function parseSearchFilters(
  searchParams: Record<string, string | string[] | undefined>,
): SearchFilters {
  const get = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const getList = (key: string) => {
    const value = searchParams[key];
    if (!value) return [];
    return Array.isArray(value) ? value : value.split(",").filter(Boolean);
  };

  return {
    destination: get("destination") || undefined,
    checkIn: get("checkIn") || undefined,
    checkOut: get("checkOut") || undefined,
    adults: Number(get("adults")) || 2,
    children: Number(get("children")) || 0,
    rooms: Number(get("rooms")) || 1,
    minPrice: get("minPrice") ? Number(get("minPrice")) : undefined,
    maxPrice: get("maxPrice") ? Number(get("maxPrice")) : undefined,
    minStarRating: get("rating") ? Number(get("rating")) : undefined,
    propertyTypes: getList("type"),
    amenities: getList("amenities"),
    freeCancellation: get("freeCancellation") === "1",
    payLater: get("payLater") === "1",
    roomFeatures: getList("roomFeatures"),
    sort: (get("sort") as SortOption) || "recommended",
    page: Number(get("page")) || 1,
  };
}
