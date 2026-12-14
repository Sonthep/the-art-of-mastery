/**
 * Pure lockout policy for password sign-in (no I/O; unit tested).
 *
 * Two counters are kept:
 * - per IP: a few wrong passwords from one address lock that address briefly;
 * - global: many failures from anywhere (e.g. rotating IPs) lock sign-in for everyone.
 *   Trade-off: an attacker can temporarily lock the owner out, but cannot keep guessing.
 */

export interface LockoutPolicy {
  maxFailures: number;
  windowSeconds: number;
  lockSeconds: number;
}

export const IP_POLICY: LockoutPolicy = { maxFailures: 5, windowSeconds: 15 * 60, lockSeconds: 15 * 60 };
export const GLOBAL_POLICY: LockoutPolicy = { maxFailures: 50, windowSeconds: 60 * 60, lockSeconds: 30 * 60 };

export interface AttemptState {
  failures: number;
  windowStart: number;
  lockedUntil: number;
}

/** Seconds until sign-in is allowed again (0 = allowed). */
export function lockRemaining(state: AttemptState | null | undefined, now: number): number {
  if (!state) return 0;
  return Math.max(0, state.lockedUntil - now);
}

/** State after one more failed attempt. */
export function afterFailure(state: AttemptState | null | undefined, now: number, policy: LockoutPolicy): AttemptState {
  const fresh = !state || now - state.windowStart >= policy.windowSeconds;
  const failures = fresh ? 1 : state.failures + 1;
  const windowStart = fresh ? now : state.windowStart;
  const lockedUntil = failures >= policy.maxFailures ? now + policy.lockSeconds : (state?.lockedUntil ?? 0);
  // Once locked, start a new window so the next lock needs a fresh run of failures.
  return failures >= policy.maxFailures ? { failures: 0, windowStart: now, lockedUntil } : { failures, windowStart, lockedUntil };
}
