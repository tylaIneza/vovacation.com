// Anonymous browsing journey: home -> search -> property detail ->
// destination page. See README.md in this directory for how to run this
// and what it does/doesn't cover.
import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.LOAD_TEST_BASE_URL || "http://localhost:3000";

export const options = {
  stages: [
    { duration: "2m", target: 1000 },
    { duration: "3m", target: 5000 },
    { duration: "5m", target: 10000 },
    { duration: "10m", target: 10000 },
    { duration: "3m", target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<1500", "p(99)<3000"],
    http_req_failed: ["rate<0.01"],
  },
};

export default function () {
  const home = http.get(`${BASE_URL}/`);
  check(home, { "home: status 200": (r) => r.status === 200 });
  sleep(1);

  const search = http.get(`${BASE_URL}/search?destination=Kigali`);
  check(search, { "search: status 200": (r) => r.status === 200 });
  sleep(1);

  const destinations = http.get(`${BASE_URL}/destinations`);
  check(destinations, { "destinations: status 200": (r) => r.status === 200 });
  sleep(1);

  const experiences = http.get(`${BASE_URL}/experiences`);
  check(experiences, { "experiences: status 200": (r) => r.status === 200 });
  sleep(Math.random() * 2 + 1);
}
