import path from "node:path";
import { one } from "@/lib/db";

export const dynamic = "force-dynamic";
export async function GET() {
  const jobs = await one<{ n: number }>("SELECT (SELECT count(*) FROM runs WHERE status IN ('queued','running'))::int + (SELECT count(*) FROM learnings WHERE status = 'running')::int AS n");
  return Response.json({ ok: true, release: path.basename(process.cwd()), working: jobs?.n });
}
