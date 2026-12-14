import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { authenticate, type AuthConfig, type Identity } from "@/lib/auth/access";
import { DEFAULT_TRAINING_TEMPLATE } from "@/lib/domain/constants";
import { getDb, schema } from "./db";
import { getEnv } from "./env";
import { newId } from "@/lib/utils/id";

export function getAuthConfig(): AuthConfig {
  const env = getEnv();
  return {
    environment: env.ENVIRONMENT ?? "",
    teamDomain: env.CF_ACCESS_TEAM_DOMAIN ?? "",
    audience: env.CF_ACCESS_AUD ?? "",
    devBypass: env.AUTH_DEV_BYPASS === "true",
    devUserEmail: env.DEV_USER_EMAIL ?? "owner@localhost",
    mode: env.AUTH_MODE === "password" ? "password" : "access",
    passwordHash: env.APP_PASSWORD_HASH ?? "",
    sessionSecret: env.SESSION_SECRET ?? "",
    ownerEmail: env.OWNER_EMAIL ?? "owner@local",
  };
}

export class UnauthorizedError extends Error {
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

/** Re-verifies the request identity server-side (never trusts forwarded identity headers). */
export const getIdentity = cache(async (): Promise<Identity> => {
  const h = await headers();
  const host = h.get("host") ?? "invalid.invalid";
  const proto = h.get("x-forwarded-proto") ?? "https";
  const url = new URL(`${proto}://${host}/`);
  const result = await authenticate(getAuthConfig(), url, new Headers(h));
  if (!result.ok) throw new UnauthorizedError(result.reason);
  return result.identity;
});

export interface CurrentUser {
  id: string;
  email: string;
  displayName: string | null;
}

/** Returns the authenticated owner, creating the profile and default settings on first use. */
export const requireUser = cache(async (): Promise<CurrentUser> => {
  const identity = await getIdentity();
  const db = getDb();
  const existing = await db.query.profiles.findFirst({
    where: eq(schema.profiles.email, identity.email),
  });
  if (existing) return { id: existing.id, email: existing.email, displayName: existing.displayName };

  const id = newId();
  await db
    .insert(schema.profiles)
    .values({ id, email: identity.email, displayName: null })
    .onConflictDoNothing({ target: schema.profiles.email });
  const created = await db.query.profiles.findFirst({ where: eq(schema.profiles.email, identity.email) });
  if (!created) throw new Error("Failed to create profile");
  await db
    .insert(schema.settings)
    .values({ userId: created.id, trainingTemplate: JSON.stringify(DEFAULT_TRAINING_TEMPLATE) })
    .onConflictDoNothing();
  return { id: created.id, email: created.email, displayName: created.displayName };
});
