/**
 * Handoff importer: validates a curriculum handoff bundle against the real
 * content registry and compiles it into `CompiledLearning`.
 *
 * Pure (no filesystem). The build script reads the files and calls `importHandoff`.
 * The import is all-or-nothing: if any error is reported, callers must not emit
 * the result (see scripts/build-content.ts), so invalid, duplicate, cyclic or
 * dangling data can never become active.
 */
import type { z } from "zod";
import {
  BATCH_FOLDERS,
  assessmentSchema,
  emptyLearning,
  gapSchema,
  integrationExerciseSchema,
  inventoryEntrySchema,
  knowledgeEdgeSchema,
  knowledgeNodeSchema,
  lessonMetaSchema,
  manifestSchema,
  pathSchema,
  relationshipSchema,
  type CompiledLearning,
  type Provenance,
  type RawHandoff,
  type Relationship,
} from "./contract";

export interface ImportIssue {
  level: "error" | "warning";
  code:
    | "missing-file"
    | "schema"
    | "count-mismatch"
    | "duplicate"
    | "unknown-lesson"
    | "unknown-discipline"
    | "unknown-node"
    | "self-loop"
    | "required-cycle"
    | "invalid-path-sequence"
    | "missing-assessment-criteria"
    | "stale-revision"
    | "coverage"
    | "orphan"
    | "unresolved-evidence-ref"
    | "unlisted-batch";
  file?: string;
  message: string;
}

/** The parts of the content registry the importer checks references against. */
export interface ImportTarget {
  lessons: Record<string, { disciplineId: string }>;
  disciplineIds: string[];
  /** Commit the content was compiled from, if known; used to flag stale handoffs. */
  currentCommit?: string | null;
  /**
   * Content files changed since a commit (null = unknown). When given, a handoff audited at an
   * older commit is only stale if lesson content actually changed since then.
   */
  contentChangesSince?: (commit: string) => string[] | null;
}

export interface ImportResult {
  ok: boolean;
  learning: CompiledLearning;
  issues: ImportIssue[];
}

const OPTIONAL_TOP_LEVEL = {
  "paths.json": pathSchema,
  "knowledge-nodes.json": knowledgeNodeSchema,
  "knowledge-edges.json": knowledgeEdgeSchema,
  "integration-exercises.json": integrationExerciseSchema,
  "gaps.json": gapSchema,
} as const;

function parseArray<S extends z.ZodTypeAny>(
  schema: S,
  value: unknown,
  file: string,
  issues: ImportIssue[],
): z.infer<S>[] {
  if (!Array.isArray(value)) {
    issues.push({ level: "error", code: "schema", file, message: `${file}: expected a JSON array` });
    return [];
  }
  const out: z.infer<S>[] = [];
  value.forEach((row, i) => {
    const r = schema.safeParse(row);
    if (r.success) out.push(r.data);
    else
      issues.push({
        level: "error",
        code: "schema",
        file,
        message: `${file}[${i}]: ${r.error.issues.map((x) => `${x.path.join(".") || "(row)"} ${x.message}`).join("; ")}`,
      });
  });
  return out;
}

/** Cycles among the given directed edges (source → target). Returns each cycle as a node list. */
export function findCycles(edges: { source: string; target: string }[]): string[][] {
  const adj = new Map<string, string[]>();
  for (const e of edges) adj.set(e.source, [...(adj.get(e.source) ?? []), e.target]);
  const state = new Map<string, 1 | 2>();
  const stack: string[] = [];
  const cycles: string[][] = [];
  const visit = (n: string) => {
    state.set(n, 1);
    stack.push(n);
    for (const m of adj.get(n) ?? []) {
      const s = state.get(m);
      if (s === 1) cycles.push([...stack.slice(stack.indexOf(m)), m]);
      else if (!s) visit(m);
    }
    stack.pop();
    state.set(n, 2);
  };
  for (const n of [...adj.keys()].sort()) if (!state.get(n)) visit(n);
  return cycles;
}

export function importHandoff(raw: RawHandoff, target: ImportTarget): ImportResult {
  const issues: ImportIssue[] = [];
  const learning = emptyLearning();
  const err = (code: ImportIssue["code"], message: string, file?: string) => issues.push({ level: "error", code, message, file });
  const warn = (code: ImportIssue["code"], message: string, file?: string) => issues.push({ level: "warning", code, message, file });
  const lessonExists = (id: string) => Object.hasOwn(target.lessons, id);
  const disciplineIds = new Set(target.disciplineIds);

  // ---- manifest ---------------------------------------------------------
  if (!("manifest.json" in raw.files)) {
    err("missing-file", "manifest.json is missing", "manifest.json");
    return { ok: false, learning, issues };
  }
  const m = manifestSchema.safeParse(raw.files["manifest.json"]);
  if (!m.success) {
    err("schema", `manifest.json: ${m.error.issues.map((x) => `${x.path.join(".")} ${x.message}`).join("; ")}`, "manifest.json");
    return { ok: false, learning, issues };
  }
  const manifest = m.data;
  const prov = (file: string): Provenance => ({ file, sourceCommit: manifest.sourceCommit });
  learning.status = manifest.status;
  learning.sourceCommit = manifest.sourceCommit;
  if (target.currentCommit && !target.currentCommit.startsWith(manifest.sourceCommit) && !manifest.sourceCommit.startsWith(target.currentCommit)) {
    const changed = target.contentChangesSince?.(manifest.sourceCommit) ?? null;
    if (changed === null || changed.length > 0) {
      learning.stale = true;
      const detail = changed
        ? `${changed.length} content file(s) changed since then (e.g. ${changed.slice(0, 3).join(", ")})`
        : `content is now at ${target.currentCommit}`;
      warn("stale-revision", `Handoff was audited at ${manifest.sourceCommit}; ${detail}. Re-check changed lessons.`, "manifest.json");
    }
  }
  if (manifest.totalAudited + manifest.totalPending + manifest.totalUnavailable !== manifest.totalDiscovered)
    err("count-mismatch", "manifest: audited + pending + unavailable must equal discovered", "manifest.json");

  // ---- inventory --------------------------------------------------------
  if (!("inventory.json" in raw.files)) err("missing-file", "inventory.json is missing", "inventory.json");
  const inventory = parseArray(inventoryEntrySchema, raw.files["inventory.json"] ?? [], "inventory.json", issues);
  for (const e of inventory) {
    if (Object.hasOwn(learning.inventory, e.lessonId)) err("duplicate", `inventory: lesson ${e.lessonId} listed twice`, "inventory.json");
    learning.inventory[e.lessonId] = e;
    if (!lessonExists(e.lessonId)) err("unknown-lesson", `inventory: ${e.lessonId} does not exist in content (stale or invented id)`, "inventory.json");
    else if (target.lessons[e.lessonId]!.disciplineId !== e.disciplineId)
      err("unknown-discipline", `inventory: ${e.lessonId} belongs to ${target.lessons[e.lessonId]!.disciplineId}, not ${e.disciplineId}`, "inventory.json");
  }
  const tally = { audited: 0, pending: 0, unavailable: 0 };
  for (const e of Object.values(learning.inventory)) tally[e.status]++;
  learning.counts = { discovered: Object.keys(learning.inventory).length, ...tally };
  if (
    learning.counts.discovered !== manifest.totalDiscovered ||
    tally.audited !== manifest.totalAudited ||
    tally.pending !== manifest.totalPending ||
    tally.unavailable !== manifest.totalUnavailable
  )
    err(
      "count-mismatch",
      `manifest counts (${manifest.totalDiscovered}/${manifest.totalAudited}/${manifest.totalPending}/${manifest.totalUnavailable}) do not match inventory (${learning.counts.discovered}/${tally.audited}/${tally.pending}/${tally.unavailable})`,
      "manifest.json",
    );
  const missingFromInventory = Object.keys(target.lessons).filter((id) => !learning.inventory[id]);
  if (missingFromInventory.length)
    warn("coverage", `${missingFromInventory.length} content lesson(s) are not in inventory yet (e.g. ${missingFromInventory.slice(0, 3).join(", ")})`, "inventory.json");
  if (manifest.status === "complete" && (tally.pending > 0 || missingFromInventory.length > 0))
    err("count-mismatch", `manifest says "complete" but ${tally.pending} lesson(s) are pending and ${missingFromInventory.length} are not inventoried`, "manifest.json");

  // ---- batches ----------------------------------------------------------
  const listed = new Set(manifest.batches);
  for (const f of Object.keys(raw.files))
    if (Object.values(BATCH_FOLDERS).some((p) => f.startsWith(p)) && !listed.has(f))
      warn("unlisted-batch", `${f} exists but is not listed in manifest.batches — not imported`, f);

  const relKeys = new Set<string>();
  const assessmentKeys = new Set<string>();
  for (const file of manifest.batches) {
    if (!(file in raw.files)) {
      err("missing-file", `manifest lists ${file} but it does not exist`, file);
      continue;
    }
    const value = raw.files[file];
    if (file.startsWith(BATCH_FOLDERS.lessons)) {
      for (const l of parseArray(lessonMetaSchema, value, file, issues)) {
        if (!lessonExists(l.lessonId)) err("unknown-lesson", `${file}: ${l.lessonId} does not exist`, file);
        else if (target.lessons[l.lessonId]!.disciplineId !== l.disciplineId)
          err("unknown-discipline", `${file}: ${l.lessonId} discipline mismatch (${l.disciplineId})`, file);
        if (Object.hasOwn(learning.lessons, l.lessonId)) err("duplicate", `${file}: lesson metadata for ${l.lessonId} appears in more than one record`, file);
        for (const d of l.relatedDisciplineIds) if (!disciplineIds.has(d)) err("unknown-discipline", `${file}: ${l.lessonId} related discipline ${d} does not exist`, file);
        learning.lessons[l.lessonId] = { ...l, provenance: prov(file) };
      }
    } else if (file.startsWith(BATCH_FOLDERS.relationships)) {
      for (const r of parseArray(relationshipSchema, value, file, issues)) {
        let valid = true;
        for (const x of [r.sourceLessonId, r.targetLessonId])
          if (!lessonExists(x)) {
            err("unknown-lesson", `${file}: relationship refers to unknown lesson ${x}`, file);
            valid = false;
          }
        if (r.sourceLessonId === r.targetLessonId) {
          err("self-loop", `${file}: ${r.sourceLessonId} relates to itself (${r.type})`, file);
          valid = false;
        }
        const key = `${r.sourceLessonId}|${r.targetLessonId}|${r.type}`;
        const symmetric = r.type === "complementary_lesson" || r.type === "cross_disciplinary_connection";
        const reverse = `${r.targetLessonId}|${r.sourceLessonId}|${r.type}`;
        if (relKeys.has(key) || (symmetric && relKeys.has(reverse))) {
          err("duplicate", `${file}: duplicate ${r.type} ${r.sourceLessonId} → ${r.targetLessonId}`, file);
          valid = false;
        }
        relKeys.add(key);
        if (valid) learning.relationships.push({ ...r, provenance: prov(file) });
      }
    } else if (file.startsWith(BATCH_FOLDERS.assessments)) {
      for (const a of parseArray(assessmentSchema, value, file, issues)) {
        if (!lessonExists(a.lessonId)) err("unknown-lesson", `${file}: assessment ${a.assessmentKey} refers to unknown lesson ${a.lessonId}`, file);
        if (assessmentKeys.has(a.assessmentKey)) err("duplicate", `${file}: duplicate assessmentKey ${a.assessmentKey}`, file);
        assessmentKeys.add(a.assessmentKey);
        const itemKeys = new Set<string>();
        for (const it of a.items) {
          if (itemKeys.has(it.itemKey)) err("duplicate", `${file}: ${a.assessmentKey} has duplicate itemKey ${it.itemKey}`, file);
          if (it.answerKey !== null && it.answerKey.trim() === "")
            err("schema", `${file}: ${a.assessmentKey}/${it.itemKey} has an empty answerKey (use null for open-ended items)`, file);
          itemKeys.add(it.itemKey);
        }
        const critKeys = new Set<string>();
        for (const c of [...a.rubric, ...a.readinessCriteria]) {
          if (critKeys.has(c.criterionKey)) err("duplicate", `${file}: ${a.assessmentKey} has duplicate criterionKey ${c.criterionKey}`, file);
          critKeys.add(c.criterionKey);
        }
        if (a.items.length === 0) err("missing-assessment-criteria", `${file}: ${a.assessmentKey} has no items`, file);
        if (a.rubric.length === 0 && a.readinessCriteria.length === 0)
          err("missing-assessment-criteria", `${file}: ${a.assessmentKey} has neither rubric nor readiness criteria`, file);
        if (a.kind === "diagnostic" && a.readinessCriteria.length === 0)
          err("missing-assessment-criteria", `${file}: diagnostic ${a.assessmentKey} must define readinessCriteria`, file);
        learning.assessments.push({ ...a, provenance: prov(file) });
      }
    } else if (Object.hasOwn(OPTIONAL_TOP_LEVEL, file) || file === "inventory.json") {
      // Single top-level files: the contract asks manifest.batches to name every imported file. Parsed below.
    } else {
      err("schema", `${file}: unknown batch — expected lessons/, relationships/ or assessments/ batches, or one of inventory.json, ${Object.keys(OPTIONAL_TOP_LEVEL).join(", ")}`, file);
    }
  }

  // acceptableEvidence is free text in the contract, but the handoff also uses structured tokens
  // ("completed:<lessonId>", "in_progress:<lessonId>", "diagnostic_pass:<assessmentKey>").
  // Unresolvable tokens are flagged (warning, since the contract does not define them).
  const diagnosticKeys = new Set(learning.assessments.filter((a) => a.kind === "diagnostic").map((a) => a.assessmentKey));
  for (const a of learning.assessments)
    for (const c of a.readinessCriteria)
      for (const token of c.acceptableEvidence) {
        const m = /^(completed|in_progress|diagnostic_pass):(.+)$/.exec(token);
        if (!m) continue;
        const [, kind, ref] = m as unknown as [string, string, string];
        const ok = kind === "diagnostic_pass" ? diagnosticKeys.has(ref) : lessonExists(ref);
        if (!ok)
          warn(
            "unresolved-evidence-ref",
            `${a.provenance.file}: ${a.assessmentKey}/${c.criterionKey} accepts "${token}" but no such ${kind === "diagnostic_pass" ? "diagnostic assessment" : "lesson"} exists`,
            a.provenance.file,
          );
      }

  // Required DAG: only reviewed required edges constrain readiness; they must be acyclic.
  const required = activeRequiredEdges(learning.relationships);
  for (const cycle of findCycles(required.map((r) => ({ source: r.sourceLessonId, target: r.targetLessonId }))))
    err("required-cycle", `required prerequisites form a cycle: ${cycle.join(" → ")}`);
  const pendingRequired = learning.relationships.filter((r) => r.type === "required_prerequisite" && r.reviewStatus !== "reviewed").length;
  if (pendingRequired) warn("coverage", `${pendingRequired} required_prerequisite edge(s) are needs_review — kept as guidance, not enforced`);

  // ---- optional top-level files ----------------------------------------
  for (const [file, schema] of Object.entries(OPTIONAL_TOP_LEVEL)) {
    if (!(file in raw.files)) continue;
    const rows = parseArray(schema as z.ZodTypeAny, raw.files[file], file, issues) as Record<string, unknown>[];
    const withProv = rows.map((r) => ({ ...r, provenance: prov(file) }));
    if (file === "paths.json") learning.paths = withProv as CompiledLearning["paths"];
    if (file === "knowledge-nodes.json") learning.nodes = withProv as CompiledLearning["nodes"];
    if (file === "knowledge-edges.json") learning.edges = withProv as CompiledLearning["edges"];
    if (file === "integration-exercises.json") learning.integrationExercises = withProv as CompiledLearning["integrationExercises"];
    if (file === "gaps.json") learning.gaps = withProv as CompiledLearning["gaps"];
  }

  // paths
  const pathKeys = new Set<string>();
  const requiredOf = new Map<string, Set<string>>();
  for (const r of required) requiredOf.set(r.targetLessonId, (requiredOf.get(r.targetLessonId) ?? new Set()).add(r.sourceLessonId));
  for (const p of learning.paths) {
    if (pathKeys.has(p.pathKey)) err("duplicate", `paths.json: duplicate pathKey ${p.pathKey}`, "paths.json");
    pathKeys.add(p.pathKey);
    const orders = new Set<number>();
    const position = new Map<string, number>();
    for (const s of p.steps) {
      if (!lessonExists(s.lessonId)) err("unknown-lesson", `paths.json: ${p.pathKey} step ${s.lessonId} does not exist`, "paths.json");
      if (orders.has(s.order)) err("invalid-path-sequence", `paths.json: ${p.pathKey} repeats order ${s.order}`, "paths.json");
      if (position.has(s.lessonId)) err("invalid-path-sequence", `paths.json: ${p.pathKey} lists ${s.lessonId} twice`, "paths.json");
      orders.add(s.order);
      position.set(s.lessonId, s.order);
    }
    for (const s of p.steps)
      for (const pre of requiredOf.get(s.lessonId) ?? [])
        if (position.has(pre) && position.get(pre)! > s.order)
          err("invalid-path-sequence", `paths.json: ${p.pathKey} places ${s.lessonId} before its required prerequisite ${pre}`, "paths.json");
  }

  // knowledge graph
  const nodeKeys = new Set<string>();
  for (const n of learning.nodes) {
    if (nodeKeys.has(n.nodeKey)) err("duplicate", `knowledge-nodes.json: duplicate nodeKey ${n.nodeKey}`, "knowledge-nodes.json");
    nodeKeys.add(n.nodeKey);
    for (const l of n.lessonIds) if (!lessonExists(l)) err("unknown-lesson", `knowledge-nodes.json: ${n.nodeKey} refers to unknown lesson ${l}`, "knowledge-nodes.json");
    if (n.type === "lesson" && n.lessonIds.length !== 1) err("schema", `knowledge-nodes.json: lesson node ${n.nodeKey} must reference exactly one lesson`, "knowledge-nodes.json");
  }
  const edgeKeys = new Set<string>();
  for (const e of learning.edges) {
    for (const k of [e.sourceNodeKey, e.targetNodeKey])
      if (!nodeKeys.has(k)) err("unknown-node", `knowledge-edges.json: unknown node ${k}`, "knowledge-edges.json");
    if (e.sourceNodeKey === e.targetNodeKey) err("self-loop", `knowledge-edges.json: ${e.sourceNodeKey} links to itself`, "knowledge-edges.json");
    const key = `${e.sourceNodeKey}|${e.targetNodeKey}|${e.type}`;
    if (edgeKeys.has(key)) err("duplicate", `knowledge-edges.json: duplicate edge ${key}`, "knowledge-edges.json");
    edgeKeys.add(key);
  }

  const exKeys = new Set<string>();
  for (const x of learning.integrationExercises) {
    if (exKeys.has(x.exerciseKey)) err("duplicate", `integration-exercises.json: duplicate ${x.exerciseKey}`, "integration-exercises.json");
    exKeys.add(x.exerciseKey);
    for (const l of x.lessonIds) if (!lessonExists(l)) err("unknown-lesson", `integration-exercises.json: ${x.exerciseKey} refers to unknown lesson ${l}`, "integration-exercises.json");
    for (const d of x.disciplineIds) if (!disciplineIds.has(d)) err("unknown-discipline", `integration-exercises.json: ${x.exerciseKey} unknown discipline ${d}`, "integration-exercises.json");
    if (x.assessmentCriteria.length === 0) err("missing-assessment-criteria", `integration-exercises.json: ${x.exerciseKey} has no assessmentCriteria`, "integration-exercises.json");
  }
  const gapKeys = new Set<string>();
  for (const g of learning.gaps) {
    if (gapKeys.has(g.gapKey)) err("duplicate", `gaps.json: duplicate ${g.gapKey}`, "gaps.json");
    gapKeys.add(g.gapKey);
    for (const l of g.affectedLessonIds) if (!lessonExists(l)) err("unknown-lesson", `gaps.json: ${g.gapKey} refers to unknown lesson ${l}`, "gaps.json");
  }

  // orphans (warnings only — absence of edges is not an error by contract)
  for (const a of learning.assessments)
    if (!learning.lessons[a.lessonId]) warn("orphan", `assessment ${a.assessmentKey} targets ${a.lessonId}, which has no lesson metadata record`);

  const ok = !issues.some((i) => i.level === "error");
  return { ok, learning: ok ? learning : emptyLearning(), issues };
}

/** Edges that may constrain readiness: reviewed required prerequisites only. */
export function activeRequiredEdges<R extends Relationship>(relationships: R[]): R[] {
  return relationships.filter((r) => r.type === "required_prerequisite" && r.reviewStatus === "reviewed");
}
