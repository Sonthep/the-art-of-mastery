import { describe, expect, it } from "vitest";
import { BACKUP_FORMAT, BACKUP_TABLE_NAMES, rowsPerStatement, validateBackup, validateRows } from "@/lib/backup/format";

const base = { format: BACKUP_FORMAT, version: 1, exportedAt: "2026-12-14T00:00:00.000Z" };

describe("backup validation", () => {
  it("accepts a well-formed backup and counts rows", () => {
    const summary = validateBackup({
      ...base,
      tables: {
        portfolioItems: [{ id: "p1", category: "song", title: "Song", currentVersion: 1 }],
        portfolioVersions: [{ id: "v1", itemId: "p1", versionNumber: 1, content: "la la" }],
        notes: [{ id: "n1", title: "t", body: "b" }],
      },
    });
    expect(summary.ok).toBe(true);
    expect(summary.total).toBe(3);
    expect(summary.counts.portfolioVersions).toBe(1);
  });

  it("rejects wrong format, unknown tables and unknown fields", () => {
    expect(validateBackup({ ...base, format: "other", tables: {} }).ok).toBe(false);
    expect(validateBackup({ ...base, tables: { users: [] } }).errors.join()).toMatch(/Unknown table/);
    expect(validateBackup({ ...base, tables: { notes: [{ id: "n", title: "t", evil: 1 }] } }).errors.join()).toMatch(/unknown field/);
  });

  it("rejects wrong types and missing required fields", () => {
    const s = validateBackup({ ...base, tables: { notes: [{ id: "n", title: 5 }, { id: "m" }] } });
    expect(s.ok).toBe(false);
    expect(s.errors.join()).toMatch(/title must be a string/);
    expect(s.errors.join()).toMatch(/title is required/);
  });

  it("detects duplicate ids and broken parent links", () => {
    expect(validateBackup({ ...base, tables: { notes: [{ id: "n", title: "a" }, { id: "n", title: "b" }] } }).errors.join()).toMatch(/duplicate id/);
    expect(
      validateBackup({ ...base, tables: { portfolioVersions: [{ id: "v", itemId: "missing", versionNumber: 1, content: "" }] } }).errors.join(),
    ).toMatch(/missing portfolioItems/);
  });

  it("always rewrites ownership to the restoring user", () => {
    const { rows, errors } = validateRows("notes", [{ id: "n", title: "t", userId: "someone-else" }], "me");
    expect(errors).toEqual([]);
    expect(rows[0]!.userId).toBe("me");
  });

  it("keeps every insert under D1's bound-parameter limit", () => {
    for (const t of BACKUP_TABLE_NAMES) expect(rowsPerStatement(t)).toBeGreaterThanOrEqual(1);
  });
});
