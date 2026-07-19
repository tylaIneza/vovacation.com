import { describe, expect, it } from "vitest";
import { canManageTarget, isLastSuperAdmin } from "./authorization-rules";

describe("canManageTarget", () => {
  it("lets a SUPER_ADMIN manage anyone", () => {
    expect(canManageTarget("SUPER_ADMIN", "SUPER_ADMIN")).toBe(true);
    expect(canManageTarget("SUPER_ADMIN", "ADMIN")).toBe(true);
    expect(canManageTarget("SUPER_ADMIN", "HOTEL_OWNER")).toBe(true);
    expect(canManageTarget("SUPER_ADMIN", "CUSTOMER")).toBe(true);
  });

  it("never lets an ADMIN manage a SUPER_ADMIN or another ADMIN", () => {
    expect(canManageTarget("ADMIN", "SUPER_ADMIN")).toBe(false);
    expect(canManageTarget("ADMIN", "ADMIN")).toBe(false);
  });

  it("lets an ADMIN manage customers and hotel owners", () => {
    expect(canManageTarget("ADMIN", "CUSTOMER")).toBe(true);
    expect(canManageTarget("ADMIN", "HOTEL_OWNER")).toBe(true);
  });

  it("never lets a non-admin manage anyone", () => {
    expect(canManageTarget("HOTEL_OWNER", "CUSTOMER")).toBe(false);
    expect(canManageTarget("CUSTOMER", "CUSTOMER")).toBe(false);
  });
});

describe("isLastSuperAdmin", () => {
  it("is true when only one Super Admin remains", () => {
    expect(isLastSuperAdmin(1)).toBe(true);
  });

  it("is true when the count is somehow zero (defensive)", () => {
    expect(isLastSuperAdmin(0)).toBe(true);
  });

  it("is false when more than one Super Admin exists", () => {
    expect(isLastSuperAdmin(2)).toBe(false);
    expect(isLastSuperAdmin(5)).toBe(false);
  });
});
