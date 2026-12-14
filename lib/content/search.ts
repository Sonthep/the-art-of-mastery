/**
 * Full-text search over the build-time search index. Runs on the server so the
 * index never ships to the browser. Substring matching is used deliberately:
 * Thai text has no word boundaries, so token-based indexing would miss matches.
 */
import searchIndex from "@/generated/search-index.js";
import type { SearchDoc } from "./schema";

export interface SearchHit extends SearchDoc {
  score: number;
  snippet: string;
}

const KIND_WEIGHT: Record<SearchDoc["kind"], number> = {
  lesson: 1.2,
  concept: 1.1,
  topic: 1,
  path: 1,
  module: 0.9,
  discipline: 0.9,
};

export function normalize(s: string): string {
  return s.normalize("NFC").toLowerCase();
}

function snippetFor(text: string, term: string, radius = 70): string {
  const idx = normalize(text).indexOf(term);
  if (idx === -1) return text.slice(0, radius * 2);
  const start = Math.max(0, idx - radius);
  const end = Math.min(text.length, idx + term.length + radius);
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
}

export function searchDocs(
  docs: SearchDoc[],
  query: string,
  opts: { limit?: number; kinds?: SearchDoc["kind"][]; publishedOnly?: boolean } = {},
): SearchHit[] {
  const q = normalize(query.trim()).slice(0, 120);
  if (!q) return [];
  const terms = [...new Set(q.split(/\s+/).filter(Boolean))].slice(0, 8);
  const hits: SearchHit[] = [];
  for (const doc of docs) {
    if (opts.kinds && !opts.kinds.includes(doc.kind)) continue;
    if (opts.publishedOnly && doc.kind === "lesson" && doc.status !== "published") continue;
    const title = normalize(doc.title);
    const titleTh = normalize(doc.titleTh);
    const text = normalize(doc.text);
    let score = 0;
    let all = true;
    for (const t of terms) {
      let s = 0;
      if (title === t || titleTh === t) s += 12;
      if (title.startsWith(t) || titleTh.startsWith(t)) s += 6;
      if (title.includes(t) || titleTh.includes(t)) s += 5;
      if (text.includes(t)) s += 1.5;
      if (s === 0) all = false;
      score += s;
    }
    if (!all || score === 0) continue;
    if (title.includes(q) || titleTh.includes(q)) score += 4;
    score *= KIND_WEIGHT[doc.kind];
    if (doc.kind === "lesson" && doc.status === "published") score *= 1.25;
    hits.push({ ...doc, score, snippet: snippetFor(doc.text, terms[0]!) });
  }
  hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  return hits.slice(0, opts.limit ?? 50);
}

export function search(query: string, opts?: Parameters<typeof searchDocs>[2]): SearchHit[] {
  return searchDocs(searchIndex, query, opts);
}
