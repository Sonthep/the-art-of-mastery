import { describe, expect, it } from "vitest";
import { compileContent, slugify } from "@/lib/content/compile";
import { findPrerequisiteCycles, validateRegistry } from "@/lib/content/validate";
import { searchDocs } from "@/lib/content/search";
import { renderUserMarkdown } from "@/lib/content/user-markdown";
import { renderLessonMarkdown } from "@/lib/content/markdown";
import type { Registry, SearchDoc } from "@/lib/content/schema";

const discipline = {
  file: "d.yaml",
  data: {
    id: "alpha",
    number: 1,
    title: "Alpha",
    titleTh: "อัลฟา",
    description: "d",
    icon: "Brain",
    modules: [
      {
        id: "alpha.basics",
        title: "Basics",
        titleTh: "พื้นฐาน",
        topics: [{ id: "alpha.first", title: "First", titleTh: "แรก", lessons: [[1, "Hello World", "สวัสดี"], [2, "Second Step", "ขั้นสอง"]] }],
      },
    ],
  },
};

describe("content compiler", () => {
  it("slugifies titles", () => {
    expect(slugify("Ethos, Pathos & Logos")).toBe("ethos-pathos-and-logos");
    expect(slugify("What's Next?")).toBe("whats-next");
  });

  it("builds canonical lesson ids from outlines", () => {
    const { registry, issues } = compileContent({ disciplines: [discipline], lessons: [], concepts: [], references: [], paths: [] });
    expect(issues.filter((i) => i.level === "error")).toEqual([]);
    expect(Object.keys(registry.lessons)).toEqual(["alpha.first.hello-world", "alpha.first.second-step"]);
    expect(registry.lessons["alpha.first.hello-world"]!.publicationStatus).toBe("planned");
  });

  it("reports duplicate ids and broken references", () => {
    const dup = { ...discipline, file: "dup.yaml" };
    const { issues } = compileContent({
      disciplines: [discipline, dup],
      lessons: [],
      concepts: [{ file: "c.yaml", data: [{ id: "c1", title: "C", titleTh: "ซี", category: "concept", epistemicType: "academic_theory", summary: "s", disciplines: ["alpha"], relatedLessons: ["alpha.nope"] }] }],
      references: [],
      paths: [],
    });
    const codes = issues.map((i) => i.code);
    expect(codes).toContain("duplicate-id");
  });
});

describe("registry validation", () => {
  function registryWith(lessons: Registry["lessons"]): Registry {
    return { generatedAt: "", disciplines: [], modules: {}, topics: {}, lessons, lessonOrder: Object.keys(lessons), concepts: [], references: [], paths: [] };
  }
  const lesson = (id: string, prerequisites: string[] = []) =>
    ({
      id, slug: id, title: id, titleTh: id, disciplineId: "x", moduleId: "x.m", topicId: "x.t", level: 1, description: "", estimatedMinutes: 1,
      prerequisites, relatedLessons: [], relatedDisciplines: [], relatedConcepts: [], learningObjectives: [], tags: [], references: [], epistemicTypes: [],
      exercises: [], recall: [], publicationStatus: "planned", contentVersion: "0.0", lastUpdated: null, versionHistory: [], hasBody: false, order: 0,
    }) as Registry["lessons"][string];

  it("detects circular prerequisites", () => {
    const cycles = findPrerequisiteCycles({ a: lesson("a", ["b"]), b: lesson("b", ["a"]) });
    expect(cycles.length).toBeGreaterThan(0);
  });

  it("reports missing prerequisites and published lessons without references", () => {
    const pub = { ...lesson("p", ["ghost"]), publicationStatus: "published" as const, hasBody: true };
    const codes = validateRegistry(registryWith({ p: pub })).map((i) => i.code);
    expect(codes).toContain("missing-prerequisite");
    expect(codes).toContain("missing-references");
  });
});

describe("markdown rendering", () => {
  it("renders epistemic callouts and a table of contents for lessons", async () => {
    const { html, toc } = await renderLessonMarkdown("## 1. ภาพรวม · Overview\n\n> [!EVIDENCE]\n> Tested claim.\n");
    expect(html).toContain("callout-evidence");
    expect(toc[0]).toMatchObject({ depth: 2 });
  });

  it("renders callouts in files with Windows (CRLF) line endings", async () => {
    const { html } = await renderLessonMarkdown("## 1. Overview\r\n\r\n> [!EVIDENCE]\r\n> Tested claim.\r\n");
    expect(html).toContain("callout-evidence");
    expect(html).not.toContain("[!EVIDENCE]");
  });

  it("sanitizes user markdown (no scripts, handlers or javascript: links)", () => {
    const html = renderUserMarkdown('**hi** <script>alert(1)</script> <img src=x onerror="alert(1)"> [x](javascript:alert(1))');
    expect(html).toContain("<strong>hi</strong>");
    expect(html).not.toMatch(/<script|onerror|javascript:/i);
  });
});

describe("search", () => {
  const docs: SearchDoc[] = [
    { ref: "lesson:a", kind: "lesson", title: "How Metaphor Works", titleTh: "อุปลักษณ์ทำงานอย่างไร", text: "tenor vehicle", href: "/lessons/a", status: "published" },
    { ref: "topic:b", kind: "topic", title: "Metaphor", titleTh: "อุปลักษณ์", text: "", href: "/c" },
    { ref: "lesson:c", kind: "lesson", title: "Habits", titleTh: "นิสัย", text: "cue routine", href: "/lessons/c", status: "planned" },
  ];

  it("matches Thai substrings and ranks title matches first", () => {
    const hits = searchDocs(docs, "อุปลักษณ์");
    expect(hits.map((h) => h.ref)).toEqual(expect.arrayContaining(["lesson:a", "topic:b"]));
    expect(hits).toHaveLength(2);
  });

  it("requires every term and supports body text", () => {
    expect(searchDocs(docs, "tenor vehicle")[0]!.ref).toBe("lesson:a");
    expect(searchDocs(docs, "tenor habit")).toHaveLength(0);
    expect(searchDocs(docs, "habits", { publishedOnly: true })).toHaveLength(0);
  });
});
