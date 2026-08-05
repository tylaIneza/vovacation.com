import { describe, expect, it } from "vitest";
import { canonicalAlternates } from "./metadata";

describe("canonicalAlternates", () => {
  it("self-references the same path for both the canonical and every hreflang entry", () => {
    const result = canonicalAlternates("/hotel/some-slug");
    expect(result?.canonical).toBe("/hotel/some-slug");
    expect(result?.languages).toEqual({
      en: "/hotel/some-slug",
      "x-default": "/hotel/some-slug",
    });
  });

  it("never fabricates an alternate-locale path that doesn't exist", () => {
    const result = canonicalAlternates("/deals/some-deal");
    const languageValues = Object.values(result?.languages ?? {});
    expect(languageValues.every((path) => path === "/deals/some-deal")).toBe(true);
  });
});
