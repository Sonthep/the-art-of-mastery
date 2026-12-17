import "server-only";
import { env } from "cloudflare:workers";

export interface AppEnv {
  DB: D1Database;
  ASSETS?: Fetcher;
  ENVIRONMENT?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  AUTH_DEV_BYPASS?: string;
  DEV_USER_EMAIL?: string;
  /** "access" (default) or "password". */
  AUTH_MODE?: string;
  /** Secret: PBKDF2 hash of the owner password (password mode). */
  APP_PASSWORD_HASH?: string;
  /** Secret: HMAC key for session cookies (password mode). */
  SESSION_SECRET?: string;
  /** Identity email for the owner profile (password mode). */
  OWNER_EMAIL?: string;
}

/** Cloudflare bindings and vars. Server-only: never import from client components. */
export function getEnv(): AppEnv {
  return env as unknown as AppEnv;
}
