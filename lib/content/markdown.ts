/**
 * Markdown → HTML for curated lesson content (build time).
 * Supports GFM tables, math (KaTeX), heading anchors and callouts:
 *
 *   > [!NOTE] / [!TIP] / [!WARNING] / [!IMPORTANT]
 *   > [!EVIDENCE] / [!THEORY] / [!PHILOSOPHY] / [!TEACHING] / [!HISTORY] / [!FRAMEWORK] / [!SYNTHESIS]
 *
 * Epistemic callouts make the status of a claim explicit (scientific evidence,
 * academic theory, philosophy, religious teaching, history, practical framework,
 * or the author's own synthesis).
 */
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeKatex from "rehype-katex";
import rehypeStringify from "rehype-stringify";

export const CALLOUTS: Record<string, { label: string; tone: string }> = {
  SOLUTION: { label: "แนวเฉลยและเหตุผล", tone: "solution" },
  NOTE: { label: "หมายเหตุ · Note", tone: "note" },
  TIP: { label: "เคล็ดลับ · Tip", tone: "tip" },
  IMPORTANT: { label: "สำคัญ · Important", tone: "important" },
  WARNING: { label: "ข้อควรระวัง · Warning", tone: "warning" },
  CAUTION: { label: "ข้อควรระวัง · Caution", tone: "warning" },
  EVIDENCE: { label: "หลักฐานทางวิทยาศาสตร์ · Scientific Evidence", tone: "evidence" },
  THEORY: { label: "ทฤษฎีทางวิชาการ · Academic Theory", tone: "theory" },
  PHILOSOPHY: { label: "แนวคิดทางปรัชญา · Philosophical Concept", tone: "philosophy" },
  TEACHING: { label: "คำสอนทางศาสนา · Religious Teaching", tone: "teaching" },
  HISTORY: { label: "การตีความทางประวัติศาสตร์ · Historical Interpretation", tone: "history" },
  FRAMEWORK: { label: "กรอบปฏิบัติ · Practical Framework", tone: "framework" },
  SYNTHESIS: { label: "การสังเคราะห์ของผู้เขียน · Author Synthesis", tone: "synthesis" },
};

/* Minimal mdast/hast typings to avoid extra type packages. */
interface MdNode {
  type: string;
  value?: string;
  depth?: number;
  children?: MdNode[];
  data?: { hName?: string; hProperties?: Record<string, unknown> };
}

function remarkCallouts() {
  return (tree: MdNode) => {
    const walk = (node: MdNode) => {
      if (!node.children) return;
      for (const child of node.children) {
        if (child.type === "blockquote") {
          const first = child.children?.[0];
          const text = first?.type === "paragraph" ? first.children?.[0] : undefined;
          if (text?.type === "text" && text.value) {
            const m = /^\[!([A-Z]+)\][ \t]*(.*?)(?:\r?\n|$)/.exec(text.value);
            const def = m ? CALLOUTS[m[1]!] : undefined;
            if (m && def) {
              const solution = m[1] === "SOLUTION";
              const customTitle = m[2]?.trim();
              text.value = text.value.slice(m[0].length);
              child.data = {
                hName: solution ? "details" : "aside",
                hProperties: { className: ["callout", `callout-${def.tone}`], "data-callout": m[1]!.toLowerCase() },
              };
              const title: MdNode = {
                type: "paragraph",
                data: { hName: solution ? "summary" : "p", hProperties: { className: ["callout-title"] } },
                children: [{ type: "text", value: customTitle || def.label }],
              };
              child.children = [title, ...(child.children ?? [])];
            }
          }
        }
        walk(child);
      }
    };
    walk(tree);
  };
}

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

function hastText(node: HastNode): string {
  if (node.type === "text") return node.value ?? "";
  return (node.children ?? []).map(hastText).join("");
}

function rehypeCollectToc(toc: { id: string; text: string; depth: number }[]) {
  return () => (tree: HastNode) => {
    const walk = (node: HastNode) => {
      if (node.type === "element" && (node.tagName === "h2" || node.tagName === "h3")) {
        const id = String(node.properties?.id ?? "");
        if (id) toc.push({ id, text: hastText(node).trim(), depth: node.tagName === "h2" ? 2 : 3 });
      }
      if (node.type === "element" && node.tagName === "table") {
        // Wrap-free responsive tables are handled in CSS; mark for styling. Tables scroll
        // horizontally on small screens, so they must be keyboard-focusable (WCAG 2.1.1).
        node.properties = { ...(node.properties ?? {}), className: ["md-table"], tabIndex: 0 };
      }
      for (const c of node.children ?? []) walk(c);
    };
    walk(tree);
  };
}

export async function renderLessonMarkdown(markdown: string) {
  const toc: { id: string; text: string; depth: number }[] = [];
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkCallouts)
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeCollectToc(toc))
    .use(rehypeKatex)
    .use(rehypeStringify)
    .process(markdown);
  return { html: String(file), toc };
}

/** Thai has no spaces between words; estimate by characters for Thai and words for Latin text. */
export function estimateReading(markdown: string): { wordCount: number; minutes: number } {
  const plain = markdown.replace(/```[\s\S]*?```/g, " ").replace(/[#>*_`|\-[\]()!]/g, " ");
  const thaiChars = (plain.match(/[฀-๿]/g) ?? []).length;
  const latinWords = (plain.replace(/[฀-๿]/g, " ").match(/[A-Za-z0-9]+/g) ?? []).length;
  // ~ 5.5 Thai characters per word on average; ~200 words/minute careful study reading.
  const words = Math.round(thaiChars / 5.5) + latinWords;
  return { wordCount: words, minutes: Math.max(1, Math.round(words / 200)) };
}
