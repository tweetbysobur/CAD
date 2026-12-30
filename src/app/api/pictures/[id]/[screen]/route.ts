import { z } from "zod";
import { getPicture } from "@/lib/building";
import { refuse } from "@/lib/http";
import { currentUser } from "@/lib/session";

const wanted = z.object({ id: z.uuid(), screen: z.enum(["phone", "wide"]) });

export async function GET(_: Request, { params }: { params: Promise<{ id: string; screen: string }> }) {
  const user = await currentUser();
  if (!user) return refuse(401, "Sign in again to continue.");
  const input = wanted.safeParse(await params);
  const picture = input.success ? await getPicture(user.id, input.data.id, input.data.screen) : undefined;
  if (!picture) return refuse(404, "There is no such picture.");
  return new Response(Buffer.from(picture.jpeg, "base64"), { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=31536000, immutable" } });
}
