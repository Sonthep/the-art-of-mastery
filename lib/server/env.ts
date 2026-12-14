import "server-only";
import { env } from "cloudflare:workers";

export interface AppEnv {
  DB: D1Database;
  ENVIRONMENT?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
  AUTH_DEV_BYPASS?: string;
  DEV_USER_EMAIL?: string;
}

/** Cloudflare bindings and vars. Server-only: never import from client components. */
export function getEnv(): AppEnv {
  return env as unknown as AppEnv;
}
