// Property -> checkout page load, read-only. Deliberately stops short of
// submitting createBooking (see README.md's "checkout-readonly.js" row for
// why: a real submit under load would create real PENDING booking rows
// holding inventory, and real Stripe Checkout Sessions).
//
// PROPERTY_SLUG/ROOM_ID must point at real, seeded data in whatever
// environment this runs against — there's no way to know these ahead of
// time from this repo alone.
import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.LOAD_TEST_BASE_URL || "http://localhost:3000";
const PROPERTY_SLUG = __ENV.LOAD_TEST_PROPERTY_SLUG;
const ROOM_ID = __ENV.LOAD_TEST_ROOM_ID;

export const options = {
  stages: [
    { duration: "1m", target: 200 },
    { duration: "3m", target: 2000 },
    { duration: "5m", target: 2000 },
    { duration: "2m", target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<2000"],
    http_req_failed: ["rate<0.01"],
  },
};

export default function () {
  if (!PROPERTY_SLUG) {
    throw new Error("Set LOAD_TEST_PROPERTY_SLUG to a real, seeded property slug in the target environment");
  }

  const property = http.get(`${BASE_URL}/hotel/${PROPERTY_SLUG}`);
  check(property, { "property page: status 200": (r) => r.status === 200 });
  sleep(1.5);

  const checkIn = "2026-10-10";
  const checkOut = "2026-10-13";

  // Availability check — the same endpoint the room selector calls
  // client-side when dates change (see checkRoomsAvailability in
  // src/actions/booking.actions.ts). Server Actions are POST-only and
  // expect Next's action-id encoding, which isn't stable/replicable from a
  // plain k6 script — this is the one step of the real user journey this
  // script can't exercise faithfully without a browser. If ROOM_ID is set,
  // it goes straight to the checkout page instead, which is a real GET
  // route and load-tests the actually expensive part (server-rendering the
  // checkout page's price breakdown, loyalty balance, saved payment
  // methods, etc. — see src/app/(marketing)/checkout/page.tsx).
  if (ROOM_ID) {
    const checkout = http.get(
      `${BASE_URL}/checkout?roomId=${ROOM_ID}&checkIn=${checkIn}&checkOut=${checkOut}&adults=2&children=0`,
    );
    check(checkout, {
      // 200 if load-testing with a session cookie already attached (see
      // auth-flow.js for how to obtain one and thread it through), 302 to
      // /login otherwise — both are "the route responded", not a failure.
      "checkout page: responded": (r) => r.status === 200 || r.status === 302,
    });
  }

  sleep(Math.random() * 2 + 1);
}
