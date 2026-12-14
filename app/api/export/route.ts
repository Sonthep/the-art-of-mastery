import { backupToMarkdown, exportBackup } from "@/lib/server/backup";
import { requireUser } from "@/lib/server/session";

export async function GET(request: Request): Promise<Response> {
  const user = await requireUser();
  const format = new URL(request.url).searchParams.get("format") === "markdown" ? "markdown" : "json";
  const backup = await exportBackup(user.id);
  const stamp = backup.exportedAt.slice(0, 10);
  const headers = {
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
  };
  if (format === "markdown") {
    return new Response(backupToMarkdown(backup, user.email), {
      headers: {
        ...headers,
        "content-type": "text/markdown; charset=utf-8",
        "content-disposition": `attachment; filename="art-of-mastery-${stamp}.md"`,
      },
    });
  }
  return new Response(JSON.stringify(backup, null, 2), {
    headers: {
      ...headers,
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="art-of-mastery-backup-${stamp}.json"`,
    },
  });
}
