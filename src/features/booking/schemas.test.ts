import { describe, expect, it } from "vitest";
import { addDays, format, subDays } from "date-fns";
import { checkoutSchema } from "./schemas";

const tomorrow = format(addDays(new Date(), 1), "yyyy-MM-dd");
const dayAfter = format(addDays(new Date(), 2), "yyyy-MM-dd");
const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");

const validInput = {
  roomId: "room_123",
  checkIn: tomorrow,
  checkOut: dayAfter,
  adults: 2,
  children: 0,
  phone: "+250788123456",
  nationality: "Rwanda",
};

describe("checkoutSchema", () => {
  it("accepts a valid booking request", () => {
    expect(checkoutSchema.safeParse(validInput).success).toBe(true);
  });

  it("rejects check-out on or before check-in", () => {
    const result = checkoutSchema.safeParse({ ...validInput, checkOut: tomorrow });
    expect(result.success).toBe(false);
  });

  it("rejects a check-in date in the past", () => {
    const result = checkoutSchema.safeParse({ ...validInput, checkIn: yesterday, checkOut: tomorrow });
    expect(result.success).toBe(false);
  });

  it("rejects a missing phone number", () => {
    const result = checkoutSchema.safeParse({ ...validInput, phone: "" });
    expect(result.success).toBe(false);
  });
});
