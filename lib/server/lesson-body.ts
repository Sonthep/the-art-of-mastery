import "server-only";
import type { LessonBody } from "@/lib/content/schema";
import { loadContentJson } from "./content-assets";

const SAFE_ID = /^[a-z0-9]+(?:[-.][a-z0-9]+)*$/;

/**
 * Load a compiled lesson body from Cloudflare Workers Static Assets (`env.ASSETS`).
 * Keeping rendered lesson HTML out of the Worker JS bundle keeps the Worker well
 * under the 3 MiB compressed Cloudflare Workers Free Plan limit even with 435+ lessons.
 */
export async function getLessonBody(id: string): Promise<LessonBody | null> {
  if (!SAFE_ID.test(id)) return null;
  return loadContentJson<LessonBody>(`lessons/${id}.json`);
}
