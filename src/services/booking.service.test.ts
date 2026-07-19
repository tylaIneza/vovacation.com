import { describe, expect, it } from "vitest";
import { computeAvailability, generateBookingNumber } from "./booking.service";

describe("computeAvailability", () => {
  it("is available when no rooms are booked", () => {
    expect(computeAvailability(5, 0, 1)).toEqual({ available: true, remaining: 5 });
  });

  it("is available when exactly enough rooms remain", () => {
    expect(computeAvailability(3, 2, 1)).toEqual({ available: true, remaining: 1 });
  });

  it("rejects when the request would oversell inventory", () => {
    expect(computeAvailability(3, 3, 1)).toEqual({ available: false, remaining: 0 });
    expect(computeAvailability(3, 2, 2)).toEqual({ available: false, remaining: 1 });
  });

  it("never reports negative remaining inventory", () => {
    expect(computeAvailability(2, 5, 1)).toEqual({ available: false, remaining: 0 });
  });
});

describe("generateBookingNumber", () => {
  it("formats as VOV-YYYYMMDD-XXXXXX", () => {
    const number = generateBookingNumber(new Date(2026, 6, 17));
    expect(number).toMatch(/^VOV-20260717-[A-Z0-9]{6}$/);
  });

  it("generates distinct suffixes across calls", () => {
    const numbers = new Set(Array.from({ length: 20 }, () => generateBookingNumber()));
    expect(numbers.size).toBeGreaterThan(1);
  });
});
