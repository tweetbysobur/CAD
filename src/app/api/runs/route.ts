import { z } from "zod";
import { RunError, startRun } from "@/lib/agent/run";
import { one } from "@/lib/db";
import { guard, refuse } from "@/lib/http";
import { PictureError, sent, smaller } from "@/lib/pictures";

const body = z.object({ instruction: z.string().trim().min(1).max(8000), conversationId: z.uuid().optional(), projectId: z.uuid().optional(), pictures: sent });
const PER_HOUR = 60;

export async function POST(request: Request) {
  const user = await guard(request);
  if (user instanceof Response) return user;
  const input = body.safeParse(await request.json().catch(() => null));
  if (!input.success) return refuse(400, "Write an instruction of up to 8,000 characters, with at most 4 pictures.");
  const recent = await one<{ n: number }>("SELECT count(*)::int AS n FROM runs WHERE user_id = $1 AND created_at > now() - interval '1 hour'", [user.id]);
  if ((recent?.n ?? 0) >= PER_HOUR) return refuse(429, `You have sent ${PER_HOUR} instructions this hour. Try again later.`);
  try {
    const pictures = await Promise.all(input.data.pictures.map((p) => smaller(Buffer.from(p, "base64"))));
    const run = await startRun(user.id, input.data.instruction, { ...input.data, pictures });
    return Response.json({ id: run.id, conversationId: run.conversationId }, { status: 202 });
  } catch (error) {
    if (error instanceof PictureError) return refuse(400, error.message);
    if (error instanceof RunError) return refuse(409, error.message);
    throw error;
  }
}
