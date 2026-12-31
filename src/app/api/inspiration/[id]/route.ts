import { z } from "zod";
import { refuse } from "@/lib/http";
import { oneInspiration } from "@/lib/pictures";
import { currentUser } from "@/lib/session";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return refuse(401, "Sign in again to continue.");
  const id = z.uuid().safeParse((await params).id);
  const picture = id.success ? await oneInspiration(user.id, id.data) : undefined;
  if (!picture) return refuse(404, "There is no such picture.");
  return new Response(Buffer.from(picture.jpeg, "base64"), { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=31536000, immutable" } });
}
