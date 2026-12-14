/**
 * Single-owner password authentication (used when Cloudflare Access is not set up).
 *
 * - The password is never stored: only a PBKDF2-SHA256 hash, kept in the
 *   APP_PASSWORD_HASH Worker secret, in the form `pbkdf2$<iterations>$<salt b64url>$<hash b64url>`.
 * - A successful login sets an HMAC-SHA256 signed session cookie. The signature key is
 *   the SESSION_SECRET Worker secret. The payload carries a fingerprint of the password
 *   hash, so changing the password invalidates every existing session.
 *
 * Iterations: Workers Free allows ~10 ms CPU per request. 30 000 iterations cost
 * roughly 4–5 ms. The hash is a server-side secret and online guessing is
 * rate-limited (see lib/server/login-guard.ts), so this is an acceptable trade-off;
 * the setup script requires a password of at least 12 characters.
 *
 * Runtime-agnostic (WebCrypto only) so it can be unit tested in Node.
 */

export const PASSWORD_ITERATIONS = 30_000;
export const MIN_PASSWORD_LENGTH = 12;
export const SESSION_COOKIE = "aom_session";
export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

const enc = new TextEncoder();

function toB64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Constant-time comparison of two byte arrays. */
function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

async function pbkdf2(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

export async function hashPassword(password: string, iterations = PASSWORD_ITERATIONS): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, iterations);
  return `pbkdf2$${iterations}$${toB64url(salt)}$${toB64url(hash)}`;
}

/** Parses a stored hash; returns null if it is malformed. */
export function parsePasswordHash(stored: string): { iterations: number; salt: Uint8Array<ArrayBuffer>; hash: Uint8Array<ArrayBuffer> } | null {
  const parts = stored.trim().split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return null;
  const iterations = Number(parts[1]);
  // Workers' WebCrypto rejects PBKDF2 above 100 000 iterations.
  if (!Number.isInteger(iterations) || iterations < 10_000 || iterations > 100_000) return null;
  try {
    const salt = fromB64url(parts[2]!);
    const hash = fromB64url(parts[3]!);
    if (salt.length < 16 || hash.length !== 32) return null;
    return { iterations, salt, hash };
  } catch {
    return null;
  }
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parsed = parsePasswordHash(stored);
  if (!parsed || !password) return false;
  const candidate = await pbkdf2(password, parsed.salt, parsed.iterations);
  return bytesEqual(candidate, parsed.hash);
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

/** Short fingerprint of the stored password hash; changes whenever the password changes. */
export async function passwordFingerprint(storedHash: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(storedHash.trim()));
  return toB64url(new Uint8Array(digest)).slice(0, 16);
}

export interface SessionPayload {
  /** Issued at (seconds since epoch). */
  iat: number;
  /** Expires at (seconds since epoch). */
  exp: number;
  /** Password fingerprint. */
  pwv: string;
}

export async function signSession(payload: SessionPayload, secret: string): Promise<string> {
  const body = toB64url(enc.encode(JSON.stringify(payload)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(body)));
  return `${body}.${toB64url(sig)}`;
}

export async function createSessionToken(secret: string, storedHash: string, nowSeconds: number): Promise<string> {
  return signSession(
    { iat: nowSeconds, exp: nowSeconds + SESSION_MAX_AGE_SECONDS, pwv: await passwordFingerprint(storedHash) },
    secret,
  );
}

/** Returns true only for a correctly signed, unexpired token issued for the current password. */
export async function verifySessionToken(
  token: string,
  secret: string,
  storedHash: string,
  nowSeconds: number,
): Promise<boolean> {
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined) return false;
  let valid: boolean;
  try {
    valid = await crypto.subtle.verify("HMAC", await hmacKey(secret), fromB64url(sig), enc.encode(body));
  } catch {
    return false;
  }
  if (!valid) return false;
  let payload: Partial<SessionPayload>;
  try {
    payload = JSON.parse(new TextDecoder().decode(fromB64url(body))) as Partial<SessionPayload>;
  } catch {
    return false;
  }
  if (typeof payload.exp !== "number" || typeof payload.iat !== "number" || typeof payload.pwv !== "string") return false;
  if (payload.exp <= nowSeconds || payload.iat > nowSeconds + 60) return false;
  return payload.pwv === (await passwordFingerprint(storedHash));
}

export function readCookie(headers: Headers, name: string): string | null {
  const cookie = headers.get("cookie");
  if (!cookie) return null;
  for (const part of cookie.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return rest.join("=") || null;
  }
  return null;
}

export function sessionCookie(token: string, secure: boolean): string {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE_SECONDS}${secure ? "; Secure" : ""}`;
}

export function clearSessionCookie(secure: boolean): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}`;
}

/** Only allow redirects to a path on this site (blocks `//evil.com` and absolute URLs). */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  if (next.startsWith("/login") || next.startsWith("/logout")) return "/";
  return next;
}
