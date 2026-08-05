// @vitest-environment node
// Touches the real dev database — see api/health/route.test.ts for why
// this needs the node environment instead of the project's jsdom default.
import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { getRoomAvailability, getRoomsAvailability } from "./booking.service";

describe("getRoomsAvailability (batched)", () => {
  it("returns the same answer as the single-room getRoomAvailability, for every real room", async () => {
    const rooms = await prisma.room.findMany({ select: { id: true }, take: 10 });
    expect(rooms.length).toBeGreaterThan(0);

    const checkIn = new Date("2026-09-10");
    const checkOut = new Date("2026-09-12");
    const roomIds = rooms.map((r) => r.id);

    const batched = await getRoomsAvailability(roomIds, checkIn, checkOut);

    for (const room of rooms) {
      const single = await getRoomAvailability(room.id, checkIn, checkOut);
      expect(batched.get(room.id)).toBe(single.available);
    }
  });

  it("returns an empty map for an empty room list without querying", async () => {
    const result = await getRoomsAvailability([], new Date("2026-09-10"), new Date("2026-09-12"));
    expect(result.size).toBe(0);
  });

  it("marks a room unavailable once a CONFIRMED booking occupies its only unit", async () => {
    const room = await prisma.room.findFirstOrThrow({ where: { quantity: 1 }, select: { id: true, property: { select: { id: true } } } });
    const user = await prisma.user.findFirstOrThrow({ select: { id: true } });

    const checkIn = new Date("2029-03-01");
    const checkOut = new Date("2029-03-03");
    const booking = await prisma.booking.create({
      data: {
        bookingNumber: `AVAIL-TEST-${Date.now()}`,
        userId: user.id,
        propertyId: room.property.id,
        roomId: room.id,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        totalAmount: 100,
        currency: "USD",
        status: "CONFIRMED",
      },
    });

    try {
      const result = await getRoomsAvailability([room.id], checkIn, checkOut);
      expect(result.get(room.id)).toBe(false);
    } finally {
      await prisma.booking.delete({ where: { id: booking.id } });
    }
  });
});
