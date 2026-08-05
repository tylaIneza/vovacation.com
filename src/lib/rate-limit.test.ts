import { describe, expect, it } from "vitest";
import { getAttemptCount, isRateLimited, recordAttempt, resetAttempts } from "./rate-limit";

// No REDIS_URL is set in the test environment, so these exercise the
// in-memory fallback path — the same path a real deployment without Redis
// configured uses (see redis.ts).

describe("rate-limit (in-memory fallback)", () => {
  it("starts at zero attempts for an unseen key", async () => {
    expect(await getAttemptCount("test:unseen-key")).toBe(0);
    expect(await isRateLimited("test:unseen-key", 5)).toBe(false);
  });

  it("counts attempts up and enforces the max", async () => {
    const key = "test:counts-up";
    for (let i = 0; i < 3; i++) await recordAttempt(key, 60);
    expect(await getAttemptCount(key)).toBe(3);
    expect(await isRateLimited(key, 3)).toBe(true);
    expect(await isRateLimited(key, 4)).toBe(false);
  });

  it("resetAttempts clears the counter", async () => {
    const key = "test:reset";
    await recordAttempt(key, 60);
    await recordAttempt(key, 60);
    expect(await getAttemptCount(key)).toBe(2);

    await resetAttempts(key);
    expect(await getAttemptCount(key)).toBe(0);
  });

  it("expires the window after windowSeconds elapses", async () => {
    const key = "test:expires";
    await recordAttempt(key, -1); // already-expired window
    expect(await getAttemptCount(key)).toBe(0);
  });
});
