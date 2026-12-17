import "server-only";
import { headers } from "next/headers";
import type { LessonBody } from "@/lib/content/schema";
import { getEnv } from "./env";

const SAFE_ID = /^[a-z0-9]+(?:[-.][a-z0-9]+)*$/;

/**
 * Load a compiled lesson body from Cloudflare Workers Static Assets (`env.ASSETS`).
 * Keeping rendered lesson HTML out of the Worker JS bundle keeps the Worker well
 * under the 3 MiB compressed Cloudflare Workers Free Plan limit even with 435+ lessons.
 */
export async function getLessonBody(id: string): Promise<LessonBody | null> {
  if (!SAFE_ID.test(id)) return null;
  const assets = getEnv().ASSETS;
  if (assets) {
    const res = await assets.fetch(new Request(`https://assets.local/_content/lessons/${id}.json`));
    if (res.ok) return (await res.json()) as LessonBody;
  }
  // In `vite dev`, @cloudflare/vite-plugin serves `public/` through the Vite HTTP server rather than `env.ASSETS`.
  if (import.meta.env.DEV) {
    const h = await headers();
    const host = h.get("host");
    if (host) {
      const res = await fetch(`http://${host}/_content/lessons/${id}.json`);
      if (res.ok) return (await res.json()) as LessonBody;
    }
  }
  return null;
}
