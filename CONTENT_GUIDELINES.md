# Content Guidelines

Rules for writing lessons, library entries and references. The validator
(`npm run content:validate`) enforces the structural parts; the rest is on the
author.

## Non-negotiables

1. **Never fabricate** citations, papers, quotations, authors, page numbers,
   DOIs or URLs. If a detail cannot be checked, leave it out or mark the
   reference `requires_verification`.
2. **Label what kind of claim it is.** Use the epistemic callouts below. Do not
   present a framework, a philosophy or a religious teaching as empirical evidence.
3. **Say where evidence is weak or contested** (e.g. replication problems,
   small samples, context dependence) in *Limitations*.
4. **Quotations:** only short, well-attested quotes; for copyrighted works
   (speeches, lyrics, books) analyse structure and paraphrase rather than
   reproduce long passages.
5. Thai is the primary language; give the English term on first use
   (e.g. อุปลักษณ์ *(metaphor)*).
6. No AI-generated scoring or "AI coach" content; exercises are self-assessed
   against an explicit rubric.

## Epistemic callouts

Write as a blockquote with a tag; the compiler renders a styled callout.

```markdown
> [!EVIDENCE]
> Supported by replicated empirical research. Name the line of research.
```

| Tag | Use for |
|---|---|
| `[!EVIDENCE]` | Empirical findings (say how strong) |
| `[!THEORY]` | Academic theory or model |
| `[!PHILOSOPHY]` | Philosophical concept or argument |
| `[!TEACHING]` | Religious or contemplative teaching (e.g. Buddhist) |
| `[!HISTORY]` | Historical example or account |
| `[!FRAMEWORK]` | Practical framework / heuristic (useful, not proven) |
| `[!SYNTHESIS]` | The author's own synthesis or opinion |

Frontmatter `epistemicTypes` lists the types the lesson relies on.

Put a worked solution after its question in a separate `> [!SOLUTION]`
blockquote. It opens on demand in the lesson reader. Keep any scenario
data needed to solve the problem outside the collapsible block.

## Lesson file

`content/disciplines/<discipline>/lessons/<slug>.md` with YAML frontmatter.
Copy an existing published lesson (e.g. `expression/lessons/how-metaphor-works.md`).

Required frontmatter: `id` (must match the outline id), `slug`, `title`,
`titleTh`, `disciplineId`, `moduleId`, `topicId`, `level`, `description`,
`estimatedMinutes`, `prerequisites`, `learningObjectives`, `references`
(ids from `references.yaml`), `epistemicTypes`, `exercises` (id, title, type,
estimatedMinutes, prompt, rubric), `recall` (q/a pairs → review cards),
`publicationStatus`, `contentVersion`, `lastUpdated`, `versionHistory`.

YAML tip: if a value contains `"` or `:` followed by more text, wrap the whole
value in single quotes.

### The 22-section standard

Number the `##` headings and give Thai · English names:

1. ภาพรวม · Overview
2. ความหมาย · Definition
3. เป้าหมายการเรียนรู้ · Learning Objectives
4. ที่มาและประวัติ · Origin and Background
5. ทฤษฎีหลัก · Core Theory
6. หลักการสำคัญ · Core Principles
7. กลไกและกระบวนการ · Mechanism
8. หลักฐานสนับสนุน · Evidence
9. ตัวอย่าง · Examples
10. กรณีศึกษา · Case Studies
11. ความเข้าใจผิด · Common Misconceptions
12. ข้อจำกัด · Limitations
13. แบบฝึกปฏิบัติ · Practical Exercises
14. โจทย์ขั้นสูง · Advanced Challenges
15. การประยุกต์ใช้ · Real-world Applications
16. ความเชื่อมโยง · Cross-disciplinary Connections
17. การประเมินตนเอง · Self-Assessment
18. คำถามทบทวน · Active Recall Questions
19. คำถามพิจารณาตนเอง · Reflection Questions
20. สรุปสาระสำคัญ · Key Takeaways
21. แหล่งอ้างอิง · References
22. แหล่งศึกษาต่อยอด · Further Reading

The validator requires, for published lessons, at least: Overview, Definition,
Learning Objectives, Core Principles, Examples, Common Misconceptions,
Limitations, Practical Exercises, Active Recall, Reflection, Key Takeaways,
References — plus at least one reference id, no missing prerequisites and no
prerequisite cycles.

Math: `$inline$` and `$$block$$` (KaTeX).

## References

Entries in `content/references/*.yaml` carry `verificationStatus`:

| Status | Meaning |
|---|---|
| `verified` | Author, title, year and any URL/DOI checked against the source by a person |
| `unverified` | Well-known work, details not yet checked |
| `requires_verification` | A specific detail (edition, DOI, page, URL) is uncertain and **must** be checked |

The app shows the status next to every reference. Currently no reference is
marked `verified`; checking them is in [CONTENT_BACKLOG.md](CONTENT_BACKLOG.md).

## Publishing workflow

1. Write the lesson with `publicationStatus: draft` (statuses: planned, draft, in_review, published, needs_revision, archived).
2. `npm run content:validate` until clean.
3. Read it in the app (`npm run dev`).
4. Check every reference you cited; update its status.
5. Set `publicationStatus: published`, `contentVersion: "1.0"`, `lastUpdated`,
   add a `versionHistory` entry, and note it in CHANGELOG.md.
