import "server-only";
import { headers } from "next/headers";
import { getEnv } from "./env";

/** Relative paths under /_content/ made only of safe segments (no "..", no absolute paths). */
const SAFE_PATH = /^(?:[a-z0-9]+(?:[-.][a-z0-9]+)*\/)*[a-z0-9]+(?:[-.][a-z0-9]+)*\.json$/;

/**
 * Loads a build-time JSON file from Workers Static Assets (`env.ASSETS`) under `/_content/`.
 * Returns null when the file does not exist (e.g. a lesson without assessments).
 */
export async function loadContentJson<T>(relPath: string): Promise<T | null> {
  if (!SAFE_PATH.test(relPath)) return null;
  const assets = getEnv().ASSETS;
  if (assets) {
    const res = await assets.fetch(new Request(`https://assets.local/_content/${relPath}`));
    if (res.ok) return (await res.json()) as T;
    if (!import.meta.env.DEV) return null;
  }
  // In `vite dev`, @cloudflare/vite-plugin serves `public/` through the Vite HTTP server rather than `env.ASSETS`.
  if (import.meta.env.DEV) {
    const h = await headers();
    const host = h.get("host");
    if (host) {
      const res = await fetch(`http://${host}/_content/${relPath}`);
      if (res.ok && (res.headers.get("content-type") ?? "").includes("json")) return (await res.json()) as T;
    }
  }
  return null;
}
