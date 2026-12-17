/**
 * Dry-run validator for a curriculum handoff bundle (read-only; writes nothing).
 *
 *   npm run learning:validate                         → validates docs/learning-architecture/curriculum
 *   npm run learning:validate -- --dir path/to/bundle → validates another folder (e.g. a Gemini branch checkout)
 *
 * Requires generated/registry.js (run `npm run content:build` first, which `learning:validate` does).
 * The real import happens in `npm run content:build`: it compiles the same bundle
 * into generated/learning.js and fails the build if the bundle has errors.
 */
import path from "node:path";
import { pathToFileURL } from "node:url";
import { importHandoff } from "../lib/learning/import";
import { contentChangesSince, currentCommit, DEFAULT_HANDOFF_DIR, loadHandoff } from "../lib/learning/load";
import type { Registry } from "../lib/content/schema";

const ROOT = path.resolve(import.meta.dirname, "..");
const argDir = process.argv.indexOf("--dir");
const dir = path.resolve(ROOT, argDir > -1 ? process.argv[argDir + 1]! : DEFAULT_HANDOFF_DIR);

async function main() {
  const registry = (await import(pathToFileURL(path.join(ROOT, "generated", "registry.js")).href)).default as Registry;
  const raw = await loadHandoff(dir);
  if (!raw) {
    console.log(`[learning] no manifest.json in ${path.relative(ROOT, dir) || dir} — nothing to validate (handoff not delivered).`);
    return;
  }
  const result = importHandoff(raw, {
    lessons: registry.lessons,
    disciplineIds: registry.disciplines.map((d) => d.id),
    currentCommit: currentCommit(ROOT),
    contentChangesSince: (commit) => contentChangesSince(ROOT, commit),
  });
  const l = result.learning;
  for (const i of result.issues) console[i.level === "error" ? "error" : "warn"](`  ${i.level === "error" ? "ERROR  " : "warning"} [${i.code}] ${i.message}`);
  const errors = result.issues.filter((i) => i.level === "error").length;
  console.log(
    `[learning] ${path.relative(ROOT, dir)}: ${Object.keys(raw.files).length} files · ${errors} error(s) · ${result.issues.length - errors} warning(s)`,
  );
  if (result.ok)
    console.log(
      `[learning] would import: status=${l.status} · inventory ${l.counts.discovered} (audited ${l.counts.audited}, pending ${l.counts.pending}, unavailable ${l.counts.unavailable}) · ` +
        `${Object.keys(l.lessons).length} lesson records · ${l.relationships.length} relationships (${l.relationships.filter((r) => r.type === "required_prerequisite" && r.reviewStatus === "reviewed").length} enforced) · ` +
        `${l.assessments.length} assessments · ${l.paths.length} paths · ${l.nodes.length} nodes · ${l.edges.length} edges · ${l.integrationExercises.length} integration exercises · ${l.gaps.length} gaps`,
    );
  else {
    console.error("[learning] bundle REJECTED — nothing would be imported.");
    process.exit(1);
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
