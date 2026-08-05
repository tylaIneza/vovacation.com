import { isRateLimited, recordAttempt, resetAttempts } from "@/lib/rate-limit";

const MAX_ATTEMPTS = 5;
const WINDOW_SECONDS = 15 * 60;

function key(email: string) {
  return `login-attempts:${email.toLowerCase()}`;
}

/** Returns true if this email is currently locked out from further attempts. */
export async function isLoginLocked(email: string): Promise<boolean> {
  return isRateLimited(key(email), MAX_ATTEMPTS);
}

export async function recordFailedLogin(email: string): Promise<void> {
  await recordAttempt(key(email), WINDOW_SECONDS);
}

export async function resetLoginAttempts(email: string): Promise<void> {
  await resetAttempts(key(email));
}
