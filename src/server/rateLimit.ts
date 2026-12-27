/**
 * Lightweight in-memory sliding-window rate limiter for auth endpoints.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function checkRateLimit(
  key: string,
  maxAttempts = 15,
  windowMs = 5 * 60 * 1000,
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || now >= current.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxAttempts - 1, retryAfterSec: 0 };
  }
  if (current.count >= maxAttempts) {
    const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }
  current.count += 1;
  return { allowed: true, remaining: Math.max(0, maxAttempts - current.count), retryAfterSec: 0 };
}

export function clearRateLimit(key?: string): void {
  if (key) {
    buckets.delete(key);
  } else {
    buckets.clear();
  }
}
