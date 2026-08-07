// Cheap baseline check — useful to run first (low VU count) to confirm the
// target environment is actually reachable and reporting healthy before
// pointing a bigger script at it, and as a lightweight ongoing canary
// during a larger run in a second k6 process.
import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.LOAD_TEST_BASE_URL || "http://localhost:3000";

export const options = {
  vus: __ENV.LOAD_TEST_VUS ? Number(__ENV.LOAD_TEST_VUS) : 50,
  duration: __ENV.LOAD_TEST_DURATION || "2m",
  thresholds: {
    http_req_duration: ["p(95)<500"],
    http_req_failed: ["rate<0.01"],
  },
};

export default function () {
  const res = http.get(`${BASE_URL}/api/health`);
  check(res, {
    "status 200 or 503": (r) => r.status === 200 || r.status === 503,
    "reports a level": (r) => {
      const body = r.json();
      return body && typeof body.level === "string";
    },
  });
  sleep(1);
}
