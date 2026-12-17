/**
 * Node-only loader for the curriculum handoff folder (build time / CLI only —
 * never imported by Worker code).
 */
import { execSync } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { RawHandoff } from "./contract";

export const DEFAULT_HANDOFF_DIR = path.join("docs", "learning-architecture", "curriculum");

async function walkJson(dir: string): Promise<string[]> {
  let entries: import("node:fs").Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const out: string[] = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walkJson(full)));
    else if (e.name.endsWith(".json")) out.push(full);
  }
  return out.sort();
}

/** Returns null when the folder has no manifest (handoff not delivered yet). */
export async function loadHandoff(dir: string): Promise<RawHandoff | null> {
  const files = await walkJson(dir);
  if (!files.some((f) => path.relative(dir, f) === "manifest.json")) return null;
  const raw: RawHandoff = { root: dir, files: {} };
  for (const f of files) {
    const rel = path.relative(dir, f).replaceAll("\\", "/");
    const text = (await fs.readFile(f, "utf8")).replace(/^﻿/, "");
    try {
      raw.files[rel] = JSON.parse(text);
    } catch (err) {
      // Keep the file present but unparseable so the importer reports a schema error for it.
      raw.files[rel] = { __parseError: (err as Error).message };
    }
  }
  return raw;
}

export function currentCommit(cwd: string): string | null {
  if (process.env.WORKERS_CI_COMMIT_SHA) return process.env.WORKERS_CI_COMMIT_SHA;
  try {
    return execSync("git rev-parse HEAD", { cwd, stdio: ["ignore", "pipe", "ignore"] }).toString().trim() || null;
  } catch {
    return null;
  }
}

/**
 * Lesson content files changed between `commit` and the working tree (what the build compiles).
 * Returns null when it cannot be determined (no git, a shallow clone without that commit, …).
 */
export function contentChangesSince(cwd: string, commit: string): string[] | null {
  if (!/^[0-9a-f]{7,40}$/i.test(commit)) return null;
  try {
    const out = execSync(`git diff --name-only ${commit} -- content/`, { cwd, stdio: ["ignore", "pipe", "ignore"] }).toString();
    return out.split("\n").map((l) => l.trim()).filter(Boolean);
  } catch {
    return null;
  }
}
