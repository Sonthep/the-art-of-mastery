import { z } from "zod";
import { BACKUP_TABLE_NAMES, validateBackup } from "@/lib/backup/format";
import { insertChunk, wipeUserData } from "@/lib/server/backup";
import { requireUser } from "@/lib/server/session";

const MAX_BODY_BYTES = 25 * 1024 * 1024;
const MAX_CHUNK_ROWS = 200;

const bodySchema = z.discriminatedUnion("phase", [
  z.object({ phase: z.literal("validate"), backup: z.unknown() }),
  z.object({ phase: z.literal("wipe"), confirm: z.literal("RESTORE") }),
  z.object({ phase: z.literal("insert"), table: z.enum(BACKUP_TABLE_NAMES as [string, ...string[]]), rows: z.array(z.unknown()).max(MAX_CHUNK_ROWS) }),
]);

/**
 * Restore is a client-driven sequence so each request stays within D1's
 * per-invocation query limits:
 *   1. validate — full structural + referential validation, no writes
 *   2. wipe     — requires the literal confirmation "RESTORE"
 *   3. insert   — validated chunks per table, parents before children
 * Same-origin is enforced for this POST by proxy.ts (CSRF protection).
 */
export async function POST(request: Request): Promise<Response> {
  const user = await requireUser();
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > MAX_BODY_BYTES) return Response.json({ error: "Backup too large" }, { status: 413 });
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
    return Response.json({ error: "Expected application/json" }, { status: 415 });
  }

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    if (body.phase === "validate") {
      return Response.json(validateBackup(body.backup));
    }
    if (body.phase === "wipe") {
      await wipeUserData(user.id);
      return Response.json({ ok: true });
    }
    const inserted = await insertChunk(user.id, body.table as (typeof BACKUP_TABLE_NAMES)[number], body.rows);
    return Response.json({ ok: true, inserted });
  } catch (err) {
    return Response.json({ error: err instanceof Error ? err.message.slice(0, 500) : "Restore failed" }, { status: 422 });
  }
}
