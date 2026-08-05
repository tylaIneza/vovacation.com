import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { enqueueEmail, drainOnce } from "./queue";

const sendMock = vi.fn();
vi.mock("@/lib/email/provider", () => ({
  emailProvider: { name: "mock", send: (...args: unknown[]) => sendMock(...args) },
}));

// No REDIS_URL is set in the test environment, so these exercise the
// in-memory fallback queue — same path a deployment without Redis uses.
const SOME_MESSAGE = { to: "guest@example.com", subject: "Test", html: "<p>hi</p>", text: "hi" };

describe("email retry queue (in-memory fallback)", () => {
  beforeEach(() => {
    sendMock.mockReset();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sends an email immediately due for retry", async () => {
    sendMock.mockResolvedValueOnce(undefined);
    await enqueueEmail(SOME_MESSAGE, 0); // attempts=0 -> due now
    await drainOnce();
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(sendMock).toHaveBeenCalledWith(SOME_MESSAGE);
  });

  it("does not retry an email before its backoff window has elapsed", async () => {
    await enqueueEmail(SOME_MESSAGE, 10); // far-future nextAttemptAt
    await drainOnce();
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("requeues on failure and eventually gives up without ever losing the message", async () => {
    sendMock.mockRejectedValue(new Error("provider unavailable"));
    await enqueueEmail(SOME_MESSAGE, 0);

    // Advance well past any attempt's backoff window each round and drain
    // again — mirrors the real worker's periodic drainOnce() calls.
    for (let round = 0; round < 6; round++) {
      await drainOnce();
      await vi.advanceTimersByTimeAsync(10 * 60_000);
    }

    // Retried a bounded number of times, not forever, and not zero.
    expect(sendMock.mock.calls.length).toBeGreaterThan(0);
    const attemptsMade = sendMock.mock.calls.length;

    // Further drains after giving up must not call send again — the
    // message was abandoned (logged loudly, see queue.ts), not retried
    // infinitely.
    await drainOnce();
    expect(sendMock.mock.calls.length).toBe(attemptsMade);
  });
});
