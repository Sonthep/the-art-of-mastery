import { search } from "@/lib/content/search";
import { requireUser } from "@/lib/server/session";

export async function GET(request: Request): Promise<Response> {
  await requireUser();
  const q = new URL(request.url).searchParams.get("q") ?? "";
  const hits = search(q, { limit: 12 }).map(({ ref, kind, title, titleTh, href, status, snippet }) => ({
    ref,
    kind,
    title,
    titleTh,
    href,
    status,
    snippet: snippet.slice(0, 160),
  }));
  return Response.json({ hits }, { headers: { "cache-control": "private, no-store" } });
}
