import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { PropertyCard } from "./property-card";
import { PreferencesProvider } from "@/components/providers/preferences-provider";

describe("PropertyCard", () => {
  it("renders the property name, location, and price", () => {
    render(
      // ConvertedPrice (rendered for fromPrice) reads the display-currency
      // preference via context — the same PreferencesProvider that wraps
      // every real page render (src/components/providers.tsx).
      <PreferencesProvider>
        <PropertyCard
          slug="kigali-heights-hotel"
          name="Kigali Heights Hotel"
          type="HOTEL"
          starRating={5}
          coverImage={null}
          cityName="Kigali"
          countryName="Rwanda"
          fromPrice={{ amount: 180, currency: "USD" }}
          rating={{ average: 4.6, count: 12 }}
        />
      </PreferencesProvider>,
    );

    expect(screen.getByText("Kigali Heights Hotel")).toBeInTheDocument();
    expect(screen.getByText("Kigali, Rwanda")).toBeInTheDocument();
    expect(screen.getByText("$180")).toBeInTheDocument();
    expect(screen.getByText("Book now")).toBeInTheDocument();
  });
});
