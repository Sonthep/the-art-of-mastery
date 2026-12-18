import { describe, expect, it } from "vitest";
import { PHILOSOPHICAL_QUOTES, quoteForDate } from "@/lib/domain/quotes";

describe("philosophical quotes", () => {
  it("provides curated quotes with Thai translations and verifiable sources", () => {
    expect(PHILOSOPHICAL_QUOTES.length).toBeGreaterThanOrEqual(5);
    for (const q of PHILOSOPHICAL_QUOTES) {
      expect(q.text.length).toBeGreaterThan(10);
      expect(q.textTh.length).toBeGreaterThan(5);
      expect(q.author.length).toBeGreaterThan(2);
      expect(q.source.length).toBeGreaterThan(2);
    }
  });

  it("selects a deterministic quote for a given date", () => {
    const a = quoteForDate("2026-12-17");
    const b = quoteForDate("2026-12-17");
    expect(a.id).toBe(b.id);
  });
});
