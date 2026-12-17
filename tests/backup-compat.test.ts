import { describe, expect, it } from "vitest";
import { BACKUP_FORMAT, validateBackup } from "@/lib/backup/format";

describe("backup compatibility with learning-architecture tables", () => {
  it("accepts a backup made before migration 0002 (no learning tables)", () => {
    const r = validateBackup({ format: BACKUP_FORMAT, version: 1, exportedAt: "2026-12-01T00:00:00.000Z", tables: { notes: [] } });
    expect(r.ok, r.errors.join("; ")).toBe(true);
  });

  it("accepts and validates rows of the new tables", () => {
    const r = validateBackup({
      format: BACKUP_FORMAT,
      version: 1,
      exportedAt: "2026-12-18T00:00:00.000Z",
      tables: {
        learningGoals: [{ id: "g1", userId: "u", goalType: "lesson", targetId: "x", note: null, createdAt: "2026-12-18T00:00:00.000Z" }],
        readinessOverrides: [{ id: "o1", userId: "u", lessonId: "x", kind: "prior_experience", note: null, createdAt: "2026-12-18T00:00:00.000Z" }],
      },
    });
    expect(r.ok, r.errors.join("; ")).toBe(true);
    expect(r.counts.learningGoals).toBe(1);
  });
});
