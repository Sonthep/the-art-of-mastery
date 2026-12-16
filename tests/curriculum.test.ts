import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import registry from "@/generated/registry.js";
import type { LessonBody } from "@/lib/content/schema";

// Read build output without making Vite bundle hundreds of lessons into the tests.
const dir = join(process.cwd(), "generated", "lessons");

describe("published curriculum", () => {
  it("includes all original lessons with exercises, review cards and references", () => {
    const files = new Set(readdirSync(dir));
    const refs = new Set(registry.references.map((r) => r.id));
    const published = Object.values(registry.lessons).filter((l) => l.publicationStatus === "published");
    expect(published.length).toBeGreaterThanOrEqual(435);
    for (const lesson of published) {
      expect(files.has(lesson.id + ".js"), lesson.id).toBe(true);
      expect(lesson.exercises.length, lesson.id).toBeGreaterThan(0);
      expect(lesson.recall.length, lesson.id).toBeGreaterThan(0);
      expect(lesson.references.length, lesson.id).toBeGreaterThan(0);
      for (const id of lesson.references) expect(refs.has(id), lesson.id).toBe(true);
    }
  });

  it("keeps the 22 numbered sections in order and resolves internal lesson links", () => {
    for (const lesson of Object.values(registry.lessons)) {
      if (lesson.publicationStatus !== "published") continue;
      const source = readFileSync(join(dir, lesson.id + ".js"), "utf8");
      const encoded = source.match(/^export default JSON\.parse\((.*)\);?\s*$/s);
      expect(encoded, lesson.id).toBeTruthy();
      const body: LessonBody = JSON.parse(JSON.parse(encoded![1]!));
      expect(body.id).toBe(lesson.id);
      const headings = body.toc.filter((h) => h.depth === 2);
      expect(headings, lesson.id).toHaveLength(22);
      expect(headings.every((h, i) => h.text.startsWith(`${i + 1}.`)), lesson.id).toBe(true);
      for (const link of body.html.matchAll(/href="\/lessons\/([^"?#]+)/g)) {
        expect(registry.lessons[link[1]!]?.hasBody, lesson.id).toBe(true);
      }
    }
  });
});
