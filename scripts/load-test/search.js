// Search/filter paths specifically (see src/app/(marketing)/search/ and
// Section 13's search optimization work) — separated from browse.js so
// search can be load-tested/tuned independently of general page traffic.
import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.LOAD_TEST_BASE_URL || "http://localhost:3000";

const DESTINATIONS = ["Kigali", "Nairobi", "Kampala", "Dar es Salaam", "Zanzibar"];

export const options = {
  stages: [
    { duration: "1m", target: 500 },
    { duration: "3m", target: 5000 },
    { duration: "5m", target: 5000 },
    { duration: "2m", target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<1200", "p(99)<2500"],
    http_req_failed: ["rate<0.01"],
  },
};

export default function () {
  const destination = DESTINATIONS[Math.floor(Math.random() * DESTINATIONS.length)];
  const checkIn = "2026-09-01";
  const checkOut = "2026-09-05";

  const plain = http.get(`${BASE_URL}/search?destination=${encodeURIComponent(destination)}`);
  check(plain, { "search (no dates): status 200": (r) => r.status === 200 });
  sleep(0.5);

  const withDates = http.get(
    `${BASE_URL}/search?destination=${encodeURIComponent(destination)}&checkIn=${checkIn}&checkOut=${checkOut}&adults=2`,
  );
  check(withDates, { "search (with dates + guests): status 200": (r) => r.status === 200 });
  sleep(0.5);

  const filtered = http.get(
    `${BASE_URL}/search?destination=${encodeURIComponent(destination)}&minPrice=50&maxPrice=300&amenities=wifi,pool`,
  );
  check(filtered, { "search (filtered): status 200": (r) => r.status === 200 });
  sleep(Math.random() * 1.5 + 0.5);
}
