import { revalidatePath } from "next/cache";
import { z } from "zod";
import { guard, refuse } from "@/lib/http";
import { removeRule } from "@/lib/rules";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await guard(request);
  if (user instanceof Response) return user;
  const id = z.uuid().safeParse((await params).id);
  if (!id.success || !(await removeRule(user.id, id.data))) return refuse(404, "This rule is not there any more.");
  revalidatePath("/profile");
  return Response.json({ ok: true });
}
