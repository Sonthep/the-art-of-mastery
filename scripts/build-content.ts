/**
 * Build-time content compiler.
 *
 *   npm run content:build      → validate + write /generated (registry, search index, lesson bodies)
 *   npm run content:validate   → validate only (no output)
 *
 * The Worker never reads the filesystem at runtime: everything it needs is
 * emitted as JSON into /generated and bundled by Vite.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import YAML from "yaml";
import { compileContent, type RawFile, type RawLessonFile } from "../lib/content/compile";
import { estimateReading, renderLessonMarkdown } from "../lib/content/markdown";
import { validateRegistry, type ValidationIssue } from "../lib/content/validate";
import type { LessonBody, Registry, SearchDoc } from "../lib/content/schema";
import { emptyLearning } from "../lib/learning/contract";
import { importHandoff } from "../lib/learning/import";
import { splitForRuntime } from "../lib/learning/split";
import { contentChangesSince, currentCommit, DEFAULT_HANDOFF_DIR, loadHandoff } from "../lib/learning/load";

/** Read a text file with line endings normalised to LF (Windows editors may write CRLF, which breaks callout parsing). */
const readText = async (f: string) => (await fs.readFile(f, "utf8")).replace(/\r\n?/g, "\n");

const ROOT = path.resolve(import.meta.dirname, "..");
const CONTENT = path.join(ROOT, "content");
const OUT = path.join(ROOT, "generated");
const PUBLIC_LESSONS = path.join(ROOT, "public", "_content", "lessons");
const PUBLIC_LEARNING = path.join(ROOT, "public", "_content", "learning");
const checkOnly = process.argv.includes("--check");

async function walk(dir: string, exts: string[]): Promise<string[]> {
  let entries: import("node:fs").Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const files: string[] = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...(await walk(full, exts)));
    else if (exts.some((x) => e.name.endsWith(x))) files.push(full);
  }
  return files.sort();
}

const rel = (f: string) => path.relative(ROOT, f).replaceAll("\\", "/");

async function readYamlFiles(dir: string, filter?: (f: string) => boolean): Promise<RawFile[]> {
  const files = (await walk(dir, [".yaml", ".yml"])).filter((f) => (filter ? filter(f) : true));
  return Promise.all(
    files.map(async (f) => {
      try {
        return { file: rel(f), data: YAML.parse(await readText(f)) as unknown };
      } catch (err) {
        throw new Error(`YAML parse error in ${rel(f)}: ${(err as Error).message.split("\n")[0]}`);
      }
    }),
  );
}

function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#>*_`|[\]()!]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildSearchIndex(registry: Registry, bodies: Map<string, string>): SearchDoc[] {
  const docs: SearchDoc[] = [];
  for (const d of registry.disciplines)
    docs.push({ ref: `discipline:${d.id}`, kind: "discipline", title: d.title, titleTh: d.titleTh, text: d.description, href: `/curriculum/${d.id}` });
  for (const m of Object.values(registry.modules))
    docs.push({ ref: `module:${m.id}`, kind: "module", title: m.title, titleTh: m.titleTh, text: m.description ?? "", href: `/curriculum/${m.disciplineId}#${m.id}`, disciplineId: m.disciplineId });
  for (const t of Object.values(registry.topics))
    docs.push({ ref: `topic:${t.id}`, kind: "topic", title: t.title, titleTh: t.titleTh, text: t.description ?? "", href: `/curriculum/${t.disciplineId}#${t.id}`, disciplineId: t.disciplineId });
  for (const l of Object.values(registry.lessons)) {
    const body = bodies.get(l.id);
    // Keep the index compact: description, tags, objectives and the first part of the body.
    const text = [l.description, l.tags.join(" "), l.learningObjectives.join(" "), body ? stripMarkdown(body).slice(0, 1500) : ""].join(" ");
    docs.push({ ref: `lesson:${l.id}`, kind: "lesson", title: l.title, titleTh: l.titleTh, text, href: `/lessons/${l.id}`, status: l.publicationStatus, disciplineId: l.disciplineId });
  }
  for (const c of registry.concepts)
    docs.push({ ref: `concept:${c.id}`, kind: "concept", title: c.title, titleTh: c.titleTh, text: `${c.summary} ${c.tags.join(" ")}`, href: `/library/${c.id}` });
  for (const p of registry.paths)
    docs.push({ ref: `path:${p.id}`, kind: "path", title: p.title, titleTh: p.titleTh, text: p.description, href: `/paths/${p.id}` });
  return docs;
}

async function main() {
  const disciplines = await readYamlFiles(path.join(CONTENT, "disciplines"), (f) => /discipline\.ya?ml$/.test(f));
  const lessonFiles = (await walk(path.join(CONTENT, "disciplines"), [".md", ".mdx"])).filter((f) => f.includes(`${path.sep}lessons${path.sep}`));
  const lessons: RawLessonFile[] = await Promise.all(
    lessonFiles.map(async (f) => {
      let parsed: matter.GrayMatterFile<string>;
      try {
        parsed = matter(await readText(f));
      } catch (err) {
        const e = err as Error & { mark?: { line?: number } };
        throw new Error(`Frontmatter parse error in ${rel(f)} (line ${(e.mark?.line ?? 0) + 1}): ${e.message.split("\n")[0]}`);
      }
      return { file: rel(f), frontmatter: parsed.data, body: parsed.content };
    }),
  );
  const concepts = [
    ...(await readYamlFiles(path.join(CONTENT, "concepts"))),
    ...(await readYamlFiles(path.join(CONTENT, "mental-models"))),
    ...(await readYamlFiles(path.join(CONTENT, "case-studies"))),
  ];
  const references = await readYamlFiles(path.join(CONTENT, "references"));
  const paths = await readYamlFiles(path.join(CONTENT, "learning-paths"));

  const { registry, issues, frontmatters } = compileContent({ disciplines, lessons, concepts, references, paths });

  const bodies = new Map<string, string>();
  const rendered = new Map<string, LessonBody>();
  const headingsByLesson: Record<string, string[]> = {};
  for (const [id, { body }] of frontmatters) {
    if (!body.trim()) continue;
    bodies.set(id, body);
    const { html, toc } = await renderLessonMarkdown(body);
    const { wordCount, minutes } = estimateReading(body);
    rendered.set(id, { id, html, toc, wordCount, readingMinutes: minutes });
    headingsByLesson[id] = toc.map((t) => t.text);
  }

  const all: ValidationIssue[] = [...issues, ...validateRegistry(registry, { headingsByLesson })];

  // Curriculum handoff (docs/learning-architecture/curriculum). Absent → empty, honest "unavailable" state.
  // Present but invalid → build fails, so invalid/cyclic/dangling data can never become active.
  const handoff = await loadHandoff(path.join(ROOT, DEFAULT_HANDOFF_DIR));
  let learning = emptyLearning();
  if (handoff) {
    const result = importHandoff(handoff, {
      lessons: registry.lessons,
      disciplineIds: registry.disciplines.map((d) => d.id),
      currentCommit: currentCommit(ROOT),
    contentChangesSince: (commit) => contentChangesSince(ROOT, commit),
    });
    for (const i of result.issues)
      all.push({ level: i.level, code: "invalid-metadata", message: `learning handoff: ${i.message}`, file: i.file });
    learning = result.learning;
    console.log(
      `[learning] handoff ${result.ok ? "imported" : "REJECTED"} (${learning.status}) · ${Object.keys(learning.lessons).length} lesson records · ${learning.relationships.length} relationships · ${learning.assessments.length} assessments · ${learning.paths.length} paths`,
    );
  } else {
    console.log(`[learning] no handoff at ${DEFAULT_HANDOFF_DIR} — learning graph unavailable (content prerequisites still shown as guidance)`);
  }
  const errors = all.filter((i) => i.level === "error");
  const warnings = all.filter((i) => i.level === "warning");

  const lessonsAll = Object.values(registry.lessons);
  const count = (s: string) => lessonsAll.filter((l) => l.publicationStatus === s).length;
  console.log(
    `[content] ${registry.disciplines.length} disciplines · ${Object.keys(registry.modules).length} modules · ${Object.keys(registry.topics).length} topics · ${lessonsAll.length} lessons ` +
      `(published ${count("published")}, draft ${count("draft")}, planned ${count("planned")}) · ${registry.concepts.length} library entries · ${registry.references.length} references · ${registry.paths.length} paths`,
  );
  for (const w of warnings) console.warn(`  warning [${w.code}] ${w.message}`);
  for (const e of errors) console.error(`  ERROR   [${e.code}] ${e.message}`);
  if (errors.length) {
    console.error(`[content] ${errors.length} error(s). Fix them before building.`);
    process.exit(1);
  }
  if (checkOnly) {
    console.log("[content] validation passed");
    return;
  }

  await fs.rm(OUT, { recursive: true, force: true });
  await fs.mkdir(path.join(OUT, "lessons"), { recursive: true });
  await fs.rm(PUBLIC_LESSONS, { recursive: true, force: true });
  await fs.mkdir(PUBLIC_LESSONS, { recursive: true });
  // Emit ES modules (JSON.parse of a string literal is the fastest way to load large data)
  // plus .d.ts files so TypeScript never has to infer types from huge JSON.
  const asModule = (data: unknown) => `export default JSON.parse(${JSON.stringify(JSON.stringify(data))});\n`;
  const schemaImport = 'import("../lib/content/schema")';
  await fs.writeFile(path.join(OUT, "registry.js"), asModule(registry));
  await fs.writeFile(path.join(OUT, "registry.d.ts"), `declare const registry: ${schemaImport}.Registry;\nexport default registry;\n`);
  // Learning data: small core bundled into the Worker, bulky parts served as static assets.
  const { core, assets: learningAssets } = splitForRuntime(learning);
  await fs.writeFile(path.join(OUT, "learning.js"), asModule(core));
  await fs.writeFile(path.join(OUT, "learning.d.ts"), `declare const learning: import("../lib/learning/split").LearningCore;\nexport default learning;\n`);
  await fs.rm(PUBLIC_LEARNING, { recursive: true, force: true });
  for (const [rel, data] of Object.entries(learningAssets)) {
    const target = path.join(ROOT, "public", "_content", rel);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, JSON.stringify(data));
  }
  await fs.writeFile(path.join(OUT, "search-index.js"), asModule(buildSearchIndex(registry, bodies)));
  await fs.writeFile(path.join(OUT, "search-index.d.ts"), `declare const index: ${schemaImport}.SearchDoc[];\nexport default index;\n`);
  for (const body of rendered.values()) {
    await fs.writeFile(path.join(OUT, "lessons", `${body.id}.js`), asModule(body));
    await fs.writeFile(path.join(PUBLIC_LESSONS, `${body.id}.json`), JSON.stringify(body));
  }
  console.log(`[content] wrote generated/ and public/_content/lessons/ (${rendered.size} lesson bodies)`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
