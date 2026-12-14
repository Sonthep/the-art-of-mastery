import "server-only";
import { eq, inArray } from "drizzle-orm";
import { afterFailure, GLOBAL_POLICY, IP_POLICY, lockRemaining, type AttemptState } from "@/lib/auth/lockout";
import { getDb, schema } from "./db";

const GLOBAL_KEY = "global";

function ipKey(headers: Headers): string {
  // Set by Cloudflare's edge; cannot be spoofed by the client on a Workers route.
  return `ip:${headers.get("cf-connecting-ip") ?? "unknown"}`;
}

async function load(keys: string[]): Promise<Map<string, AttemptState>> {
  const rows = await getDb().select().from(schema.loginAttempts).where(inArray(schema.loginAttempts.key, keys));
  return new Map(rows.map((r) => [r.key, { failures: r.failures, windowStart: r.windowStart, lockedUntil: r.lockedUntil }]));
}

/** Seconds until this client may try again (0 = allowed). */
export async function signInLockRemaining(headers: Headers, now: number): Promise<number> {
  const ip = ipKey(headers);
  const states = await load([ip, GLOBAL_KEY]);
  return Math.max(lockRemaining(states.get(ip), now), lockRemaining(states.get(GLOBAL_KEY), now));
}

export async function recordSignInFailure(headers: Headers, now: number): Promise<void> {
  const ip = ipKey(headers);
  const states = await load([ip, GLOBAL_KEY]);
  const db = getDb();
  const next: [string, AttemptState][] = [
    [ip, afterFailure(states.get(ip), now, IP_POLICY)],
    [GLOBAL_KEY, afterFailure(states.get(GLOBAL_KEY), now, GLOBAL_POLICY)],
  ];
  await db.batch(
    next.map(([key, s]) =>
      db
        .insert(schema.loginAttempts)
        .values({ key, ...s })
        .onConflictDoUpdate({ target: schema.loginAttempts.key, set: { ...s } }),
    ) as unknown as Parameters<typeof db.batch>[0],
  );
}

export async function clearSignInFailures(headers: Headers): Promise<void> {
  await getDb().delete(schema.loginAttempts).where(eq(schema.loginAttempts.key, ipKey(headers)));
}
