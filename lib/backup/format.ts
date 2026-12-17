/**
 * Backup format + validation (pure — no DB access, unit tested).
 *
 * A backup contains every user-owned table except `profiles`. Rows keep their
 * ids; `userId` is rewritten to the restoring user, so a backup can only ever
 * write into the account of whoever restores it.
 */
import { getTableColumns, type Column } from "drizzle-orm";
import type { SQLiteTable } from "drizzle-orm/sqlite-core";
import * as schema from "@/lib/db/schema";

export const BACKUP_FORMAT = "the-art-of-mastery-backup";
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_ROWS = 100_000;
export const MAX_TEXT_LENGTH = 500_000;

/** Insert order: parents before children. Deletion uses the reverse order. */
export const BACKUP_TABLES = {
  settings: schema.settings,
  lessonProgress: schema.lessonProgress,
  trainingPlans: schema.trainingPlans,
  trainingPlanItems: schema.trainingPlanItems,
  trainingSessions: schema.trainingSessions,
  exerciseSubmissions: schema.exerciseSubmissions,
  exerciseRevisions: schema.exerciseRevisions,
  reviewCards: schema.reviewCards,
  reviewHistory: schema.reviewHistory,
  masteryAssessments: schema.masteryAssessments,
  masteryEvidence: schema.masteryEvidence,
  bookmarks: schema.bookmarks,
  highlights: schema.highlights,
  notes: schema.notes,
  journalEntries: schema.journalEntries,
  portfolioItems: schema.portfolioItems,
  portfolioVersions: schema.portfolioVersions,
  personalReferences: schema.personalReferences,
  customKnowledgeNodes: schema.customKnowledgeNodes,
  customKnowledgeEdges: schema.customKnowledgeEdges,
  milestones: schema.milestones,
  learningGoals: schema.learningGoals,
  learningEvidence: schema.learningEvidence,
  readinessOverrides: schema.readinessOverrides,
} satisfies Record<string, SQLiteTable>;

export type BackupTableName = keyof typeof BACKUP_TABLES;
export const BACKUP_TABLE_NAMES = Object.keys(BACKUP_TABLES) as BackupTableName[];

export type Row = Record<string, string | number | boolean | null>;

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  tables: Partial<Record<BackupTableName, Row[]>>;
}

export interface BackupSummary {
  ok: boolean;
  errors: string[];
  counts: Partial<Record<BackupTableName, number>>;
  total: number;
  exportedAt: string | null;
}

/** Parent links checked for referential integrity inside the backup. */
const PARENT_LINKS: { table: BackupTableName; column: string; parent: BackupTableName; nullable?: boolean }[] = [
  { table: "trainingPlanItems", column: "planId", parent: "trainingPlans" },
  { table: "exerciseRevisions", column: "submissionId", parent: "exerciseSubmissions" },
  { table: "reviewHistory", column: "cardId", parent: "reviewCards" },
  { table: "masteryEvidence", column: "assessmentId", parent: "masteryAssessments", nullable: true },
  { table: "portfolioVersions", column: "itemId", parent: "portfolioItems" },
];

function checkValue(col: Column, value: unknown): string | null {
  if (value === null || value === undefined) {
    return col.notNull && !col.hasDefault ? "is required" : null;
  }
  switch (col.dataType) {
    case "string":
      if (typeof value !== "string") return "must be a string";
      if (value.length > MAX_TEXT_LENGTH) return "is too long";
      return null;
    case "number":
      return typeof value === "number" && Number.isFinite(value) && Number.isInteger(value) ? null : "must be an integer";
    case "boolean":
      return typeof value === "boolean" || value === 0 || value === 1 ? null : "must be a boolean";
    default:
      return null;
  }
}

/** Validates and normalizes the rows of one table. Unknown keys are rejected. */
export function validateRows(name: BackupTableName, rows: unknown, userId?: string): { rows: Row[]; errors: string[] } {
  const errors: string[] = [];
  if (!Array.isArray(rows)) return { rows: [], errors: [`${name}: must be an array`] };
  const columns = getTableColumns(BACKUP_TABLES[name]) as Record<string, Column>;
  const out: Row[] = [];
  rows.forEach((raw, i) => {
    if (errors.length > 20) return;
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      errors.push(`${name}[${i}]: must be an object`);
      return;
    }
    const row: Row = {};
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
      const col = columns[key];
      if (!col) {
        errors.push(`${name}[${i}]: unknown field "${key}"`);
        continue;
      }
      const problem = key === "userId" ? null : checkValue(col, value);
      if (problem) errors.push(`${name}[${i}].${key} ${problem}`);
      else if (value !== undefined) row[key] = col.dataType === "boolean" && typeof value === "number" ? value === 1 : (value as Row[string]);
    }
    for (const [key, col] of Object.entries(columns)) {
      if (key === "userId") continue;
      if (col.notNull && !col.hasDefault && (row[key] === undefined || row[key] === null)) {
        errors.push(`${name}[${i}].${key} is required`);
      }
    }
    if ("userId" in columns) row.userId = userId ?? "";
    out.push(row);
  });
  return { rows: out, errors };
}

export function validateBackup(input: unknown): BackupSummary {
  const errors: string[] = [];
  const counts: BackupSummary["counts"] = {};
  if (typeof input !== "object" || input === null) return { ok: false, errors: ["Backup must be a JSON object"], counts, total: 0, exportedAt: null };
  const b = input as Record<string, unknown>;
  if (b.format !== BACKUP_FORMAT) errors.push(`Unrecognized format (expected "${BACKUP_FORMAT}")`);
  if (b.version !== BACKUP_VERSION) errors.push(`Unsupported backup version ${String(b.version)}`);
  const tables = b.tables;
  if (typeof tables !== "object" || tables === null || Array.isArray(tables)) {
    errors.push("Missing tables");
    return { ok: false, errors, counts, total: 0, exportedAt: null };
  }
  let total = 0;
  const ids = new Map<BackupTableName, Set<string>>();
  for (const [name, rows] of Object.entries(tables as Record<string, unknown>)) {
    if (!(name in BACKUP_TABLES)) {
      errors.push(`Unknown table "${name}"`);
      continue;
    }
    const t = name as BackupTableName;
    const result = validateRows(t, rows, "validation");
    errors.push(...result.errors.slice(0, 20));
    counts[t] = result.rows.length;
    total += result.rows.length;
    const idSet = new Set<string>();
    for (const r of result.rows) {
      const key = t === "settings" ? "settings" : String(r.id ?? "");
      if (idSet.has(key)) errors.push(`${t}: duplicate id ${key}`);
      idSet.add(key);
    }
    ids.set(t, idSet);
    if (t === "settings" && result.rows.length > 1) errors.push("settings: at most one row");
  }
  if (total > MAX_BACKUP_ROWS) errors.push(`Too many rows (${total} > ${MAX_BACKUP_ROWS})`);

  for (const link of PARENT_LINKS) {
    const rows = (tables as Record<string, unknown>)[link.table];
    if (!Array.isArray(rows)) continue;
    const parents = ids.get(link.parent) ?? new Set<string>();
    for (const r of rows as Record<string, unknown>[]) {
      const v = r?.[link.column];
      if ((v === null || v === undefined) && link.nullable) continue;
      if (typeof v !== "string" || !parents.has(v)) {
        errors.push(`${link.table}.${link.column} references a missing ${link.parent} row (${String(v)})`);
        break;
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors: errors.slice(0, 50),
    counts,
    total,
    exportedAt: typeof b.exportedAt === "string" ? b.exportedAt : null,
  };
}

/** Rows per INSERT so that bound parameters stay under D1's 100-per-statement limit. */
export function rowsPerStatement(name: BackupTableName): number {
  const cols = Object.keys(getTableColumns(BACKUP_TABLES[name])).length;
  return Math.max(1, Math.floor(95 / cols));
}
