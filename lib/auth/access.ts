/**
 * Cloudflare Access verification.
 *
 * In production every request must carry a valid Access JWT
 * (Cf-Access-Jwt-Assertion header, or the CF_Authorization cookie), signed by
 * the team's keys, with the configured audience (AUD) tag. Identity headers such
 * as Cf-Access-Authenticated-User-Email are NEVER trusted on their own.
 *
 * This module is runtime-agnostic (no Worker imports) so it can be unit tested.
 */
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";

export interface AuthConfig {
  environment: string;
  teamDomain: string;
  audience: string;
  devBypass: boolean;
  devUserEmail: string;
}

export interface Identity {
  email: string;
  subject: string;
  method: "cloudflare-access" | "dev-bypass";
}

export type AuthResult = { ok: true; identity: Identity } | { ok: false; status: 401 | 403 | 500; reason: string };

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

export function normalizeTeamDomain(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  return trimmed.startsWith("https://") ? trimmed : `https://${trimmed}`;
}

/**
 * The dev bypass is honoured only when ALL of the following hold:
 * - AUTH_DEV_BYPASS is exactly "true"
 * - ENVIRONMENT is set and is not "production"
 * - the request hostname is a loopback host
 */
export function isDevBypassAllowed(config: AuthConfig, url: URL): boolean {
  if (!config.devBypass) return false;
  if (!config.environment || config.environment === "production") return false;
  return LOCAL_HOSTS.has(url.hostname);
}

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function getJwks(teamDomain: string) {
  let jwks = jwksCache.get(teamDomain);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`${teamDomain}/cdn-cgi/access/certs`));
    jwksCache.set(teamDomain, jwks);
  }
  return jwks;
}

export function readAccessToken(headers: Headers): string | null {
  const header = headers.get("cf-access-jwt-assertion");
  if (header) return header;
  const cookie = headers.get("cookie");
  if (!cookie) return null;
  for (const part of cookie.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === "CF_Authorization") return rest.join("=") || null;
  }
  return null;
}

export type JwtVerifier = (token: string, teamDomain: string, audience: string) => Promise<JWTPayload>;

export const verifyWithAccess: JwtVerifier = async (token, teamDomain, audience) => {
  const { payload } = await jwtVerify(token, getJwks(teamDomain), {
    issuer: teamDomain,
    audience,
    algorithms: ["RS256"],
  });
  return payload;
};

export async function authenticate(
  config: AuthConfig,
  url: URL,
  headers: Headers,
  verify: JwtVerifier = verifyWithAccess,
): Promise<AuthResult> {
  if (isDevBypassAllowed(config, url)) {
    const email = config.devUserEmail || "owner@localhost";
    return { ok: true, identity: { email, subject: `dev:${email}`, method: "dev-bypass" } };
  }

  const teamDomain = normalizeTeamDomain(config.teamDomain);
  if (!teamDomain || !config.audience) {
    // Fail closed: a missing Access configuration must never expose private data.
    return { ok: false, status: 500, reason: "Authentication is not configured" };
  }

  const token = readAccessToken(headers);
  if (!token) return { ok: false, status: 401, reason: "Missing Cloudflare Access token" };

  try {
    const payload = await verify(token, teamDomain, config.audience);
    const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
    if (!email || !payload.sub) return { ok: false, status: 403, reason: "Token has no identity" };
    return { ok: true, identity: { email, subject: payload.sub, method: "cloudflare-access" } };
  } catch {
    return { ok: false, status: 403, reason: "Invalid Cloudflare Access token" };
  }
}

/**
 * CSRF safeguard for state-changing requests: the browser-sent Origin (or,
 * failing that, Sec-Fetch-Site) must show the request came from this site.
 */
export function isSameOriginMutation(method: string, url: URL, headers: Headers): boolean {
  const m = method.toUpperCase();
  if (m === "GET" || m === "HEAD" || m === "OPTIONS") return true;
  const origin = headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host === url.host;
    } catch {
      return false;
    }
  }
  const site = headers.get("sec-fetch-site");
  return site === "same-origin";
}
