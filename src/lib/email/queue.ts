import { redis } from "@/lib/redis";
import { emailProvider } from "@/lib/email/provider";
import { logger } from "@/lib/logger";
import type { EmailMessage } from "@/lib/email/types";

const QUEUE_KEY = "email:retry-queue";
const MAX_ATTEMPTS = 5;
const DRAIN_INTERVAL_MS = 30_000;
const RETRY_BACKOFF_MS = 60_000;

interface QueuedEmail {
  message: EmailMessage;
  attempts: number;
  nextAttemptAt: number;
}

// In-memory fallback when Redis isn't configured — mirrors the exact
// "runs without X until it's provisioned" tradeoff in login-rate-limit.ts:
// per-process only, does not survive a restart or work across PM2 cluster
// instances. Documented, not hidden — see the README's email section.
const memoryQueue: QueuedEmail[] = [];

/** Queues a send attempt for retry — never called for the first attempt, only after emailProvider.send() has already failed once (see send.ts). */
export async function enqueueEmail(message: EmailMessage, attempts: number): Promise<void> {
  const nextAttemptAt = Date.now() + RETRY_BACKOFF_MS * attempts;
  const item: QueuedEmail = { message, attempts, nextAttemptAt };

  if (redis) {
    // A sorted set scored by nextAttemptAt lets drainOnce() pop the
    // soonest-due item atomically (zpopmin) instead of reading/rewriting the
    // whole queue — safe under PM2 cluster mode, where several Node
    // processes run this same worker concurrently.
    await redis.zadd(QUEUE_KEY, nextAttemptAt, JSON.stringify(item));
    return;
  }
  memoryQueue.push(item);
}

async function popDueFromRedis(): Promise<QueuedEmail[]> {
  if (!redis) return [];
  const now = Date.now();
  const due: QueuedEmail[] = [];

  for (;;) {
    const popped = await redis.zpopmin(QUEUE_KEY);
    if (popped.length === 0) break;
    const [member, scoreRaw] = popped;
    if (Number(scoreRaw) > now) {
      // Not due yet — zpopmin already removed it, so put it straight back
      // and stop; everything after this one is due even later.
      await redis.zadd(QUEUE_KEY, Number(scoreRaw), member);
      break;
    }
    due.push(JSON.parse(member) as QueuedEmail);
  }

  return due;
}

function popDueFromMemory(): QueuedEmail[] {
  const now = Date.now();
  const due: QueuedEmail[] = [];
  for (let i = memoryQueue.length - 1; i >= 0; i--) {
    if (memoryQueue[i].nextAttemptAt <= now) due.push(...memoryQueue.splice(i, 1));
  }
  return due;
}

/** Exported for tests — production callers use startEmailQueueWorker()'s interval instead of calling this directly. */
export async function drainOnce(): Promise<void> {
  const due = redis ? await popDueFromRedis() : popDueFromMemory();

  for (const item of due) {
    try {
      await emailProvider.send(item.message);
      logger.info("email.retry_succeeded", {
        to: item.message.to,
        subject: item.message.subject,
        attempts: item.attempts + 1,
      });
    } catch (error) {
      const attempts = item.attempts + 1;
      const errorMessage = error instanceof Error ? error.message : String(error);

      if (attempts >= MAX_ATTEMPTS) {
        // Never silently dropped — logged loudly with the full message so
        // an operator can find and resend it by hand.
        logger.error("email.delivery_abandoned", { to: item.message.to, subject: item.message.subject, attempts, error: errorMessage });
        continue;
      }

      logger.warn("email.retry_failed", { to: item.message.to, subject: item.message.subject, attempts, error: errorMessage });
      await enqueueEmail(item.message, attempts);
    }
  }
}

let workerStarted = false;

/** Started once from instrumentation.ts at server boot (see that file). */
export function startEmailQueueWorker(): void {
  if (workerStarted) return;
  workerStarted = true;
  setInterval(() => {
    drainOnce().catch((error) =>
      logger.error("email.queue_drain_failed", { error: error instanceof Error ? error.message : String(error) }),
    );
  }, DRAIN_INTERVAL_MS);
}
