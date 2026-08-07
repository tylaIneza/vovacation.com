// Login page load + a real Auth.js credentials sign-in. Needs a seeded
// test account — never point this at real user accounts or production.
// Auth.js's Credentials provider needs a CSRF token first (GET
// /api/auth/csrf), then POSTs to /api/auth/callback/credentials with that
// token — this mirrors what the actual login form does client-side.
import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.LOAD_TEST_BASE_URL || "http://localhost:3000";
const EMAIL = __ENV.LOAD_TEST_EMAIL;
const PASSWORD = __ENV.LOAD_TEST_PASSWORD;

export const options = {
  stages: [
    { duration: "1m", target: 100 },
    { duration: "3m", target: 1000 },
    { duration: "3m", target: 1000 },
    { duration: "2m", target: 0 },
  ],
  thresholds: {
    http_req_duration: ["p(95)<2000"],
    http_req_failed: ["rate<0.02"],
  },
};

export default function () {
  if (!EMAIL || !PASSWORD) {
    throw new Error("Set LOAD_TEST_EMAIL and LOAD_TEST_PASSWORD to a seeded test account before running this script");
  }

  const loginPage = http.get(`${BASE_URL}/login`);
  check(loginPage, { "login page: status 200": (r) => r.status === 200 });

  const csrfRes = http.get(`${BASE_URL}/api/auth/csrf`);
  check(csrfRes, { "csrf: status 200": (r) => r.status === 200 });
  const csrfToken = csrfRes.json("csrfToken");

  const signInRes = http.post(
    `${BASE_URL}/api/auth/callback/credentials`,
    { email: EMAIL, password: PASSWORD, csrfToken, redirect: "false", json: "true" },
    { headers: { "Content-Type": "application/x-www-form-urlencoded" } },
  );
  check(signInRes, {
    // Auth.js redirects (302) on both success and failure here since
    // redirect:false still 302s to a callback URL when hit directly via
    // http.post rather than through the browser JS client — a definitive
    // pass/fail check needs inspecting the Set-Cookie session token, which
    // is deployment-specific (cookie name depends on NEXTAUTH_URL's
    // protocol) — left as a documented follow-up rather than guessed here.
    "sign-in: got a response": (r) => r.status === 200 || r.status === 302,
  });

  sleep(Math.random() * 2 + 1);
}
