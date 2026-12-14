import "server-only";
import { eq } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { getLesson, registry } from "@/lib/content/registry";
import { BACKUP_FORMAT, BACKUP_TABLE_NAMES, BACKUP_TABLES, BACKUP_VERSION, rowsPerStatement, validateRows, type Backup, type BackupTableName, type Row } from "@/lib/backup/format";
import { JOURNAL_TYPES, PORTFOLIO_CATEGORIES, masteryLabel } from "@/lib/domain/constants";
import { getDb } from "./db";

function userColumn(name: BackupTableName) {
  const t = BACKUP_TABLES[name] as unknown as { userId: Parameters<typeof eq>[0] };
  return t.userId;
}

export async function exportBackup(userId: string): Promise<Backup> {
  const db = getDb();
  const tables: Backup["tables"] = {};
  for (const name of BACKUP_TABLE_NAMES) {
    const rows = await db.select().from(BACKUP_TABLES[name]).where(eq(userColumn(name), userId));
    tables[name] = (rows as Row[]).map(({ userId: _u, ...rest }) => {
      void _u;
      return rest;
    });
  }
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), tables };
}

/** Deletes every row owned by the user (children first). Profiles are kept. */
export async function wipeUserData(userId: string): Promise<void> {
  const db = getDb();
  const statements = [...BACKUP_TABLE_NAMES].reverse().map((name) => db.delete(BACKUP_TABLES[name]).where(eq(userColumn(name), userId)));
  await db.batch(statements as unknown as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]]);
}

/** Inserts one validated chunk of rows for a table, rewriting ownership to `userId`. */
export async function insertChunk(userId: string, name: BackupTableName, rawRows: unknown): Promise<number> {
  const { rows, errors } = validateRows(name, rawRows, userId);
  if (errors.length) throw new Error(errors.slice(0, 5).join("; "));
  if (rows.length === 0) return 0;
  const db = getDb();
  const size = rowsPerStatement(name);
  const statements: BatchItem<"sqlite">[] = [];
  for (let i = 0; i < rows.length; i += size) {
    statements.push(db.insert(BACKUP_TABLES[name]).values(rows.slice(i, i + size) as never) as unknown as BatchItem<"sqlite">);
  }
  await db.batch(statements as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]]);
  return rows.length;
}

/* ---------------- Markdown export ---------------- */

function section(title: string, body: string[]): string {
  return body.length ? `\n## ${title}\n\n${body.join("\n\n")}\n` : "";
}

export function backupToMarkdown(backup: Backup, email: string): string {
  const t = backup.tables;
  const str = (v: unknown) => (typeof v === "string" ? v : v === null || v === undefined ? "" : String(v));
  const lines: string[] = [
    `# The Art of Mastery — Export`,
    ``,
    `- Account: ${email}`,
    `- Exported: ${backup.exportedAt}`,
  ];

  const journal = (t.journalEntries ?? []).slice().sort((a, b) => str(b.entryDate).localeCompare(str(a.entryDate)));
  lines.push(
    section(
      "Journal",
      journal.map(
        (j) =>
          `### ${str(j.title)}\n\n*${JOURNAL_TYPES.find((x) => x.key === j.entryType)?.label ?? str(j.entryType)} · ${str(j.entryDate)}*\n\n${str(j.body)}`,
      ),
    ),
  );

  lines.push(
    section(
      "Notes",
      (t.notes ?? []).map((n) => {
        const lesson = n.lessonId ? getLesson(str(n.lessonId)) : null;
        return `### ${str(n.title)}\n\n${lesson ? `*Lesson: ${lesson.title}*\n\n` : ""}${str(n.body)}`;
      }),
    ),
  );

  const versions = t.portfolioVersions ?? [];
  lines.push(
    section(
      "Portfolio",
      (t.portfolioItems ?? []).map((p) => {
        const latest = versions
          .filter((v) => v.itemId === p.id)
          .sort((a, b) => Number(b.versionNumber) - Number(a.versionNumber))[0];
        const cat = PORTFOLIO_CATEGORIES.find((c) => c.key === p.category)?.label ?? str(p.category);
        return `### ${str(p.title)}\n\n*${cat} · v${str(p.currentVersion)} · ${str(p.status)}*\n\n${str(latest?.content)}`;
      }),
    ),
  );

  lines.push(
    section(
      "Exercise submissions",
      (t.exerciseSubmissions ?? [])
        .filter((s) => s.status === "submitted")
        .map((s) => {
          const lesson = s.lessonId ? registry.lessons[str(s.lessonId)] : null;
          const ex = lesson?.exercises.find((e) => e.id === s.exerciseId);
          return `### ${ex?.title ?? str(s.exerciseId)}\n\n*${lesson?.title ?? ""} · revision ${str(s.revisionCount)} · self-score ${str(s.selfScore) || "—"}*\n\n${str(s.answer)}${s.selfEvaluation ? `\n\n**Self-evaluation:** ${str(s.selfEvaluation)}` : ""}`;
        }),
    ),
  );

  lines.push(
    section(
      "Mastery assessments",
      (t.masteryAssessments ?? []).map(
        (a) =>
          `### ${str(a.skillKey)} — ${masteryLabel(Number(a.level))}\n\n*${str(a.assessedAt)}*\n\n${[
            ["Self-assessment", a.selfAssessment],
            ["Practical performance", a.practicalPerformance],
            ["Real-world applications", a.realWorldApplications],
            ["Weaknesses", a.weaknesses],
            ["Improvement plan", a.improvementPlan],
          ]
            .filter(([, v]) => v)
            .map(([k, v]) => `**${str(k)}:** ${str(v)}`)
            .join("\n\n")}`,
      ),
    ),
  );

  lines.push(
    section(
      "Personal references",
      (t.personalReferences ?? []).map(
        (r) => `- ${str(r.title)}${r.author ? ` — ${str(r.author)}` : ""}${r.publicationYear ? ` (${str(r.publicationYear)})` : ""} · ${str(r.verificationStatus)}${r.url ? ` · ${str(r.url)}` : ""}`,
      ),
    ),
  );

  return lines.join("\n");
}
