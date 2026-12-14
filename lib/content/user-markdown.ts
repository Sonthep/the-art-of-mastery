/**
 * Renders user-authored Markdown (journal, notes, portfolio) to sanitized HTML.
 * Raw HTML in the source is dropped (remark-rehype without allowDangerousHtml)
 * and the output is additionally passed through rehype-sanitize's GitHub schema,
 * so user content can never inject scripts, event handlers or javascript: URLs.
 */
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";

const schema = {
  ...defaultSchema,
  protocols: { ...defaultSchema.protocols, href: ["http", "https", "mailto"] },
};

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSanitize, schema)
  .use(rehypeStringify);

export function renderUserMarkdown(markdown: string): string {
  if (!markdown.trim()) return "";
  return String(processor.processSync(markdown));
}
