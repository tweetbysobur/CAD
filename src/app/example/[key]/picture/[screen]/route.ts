import { refuse } from "@/lib/http";
import { sharedPicture } from "@/lib/sharing";

export async function GET(_: Request, { params }: { params: Promise<{ key: string; screen: string }> }) {
  const { key, screen } = await params;
  const picture = await sharedPicture(key, screen);
  if (!picture) return refuse(404, "There is no such picture.");
  // Short, so a page that is no longer shared disappears soon.
  return new Response(Buffer.from(picture.jpeg, "base64"), { headers: { "content-type": "image/jpeg", "cache-control": "private, max-age=300" } });
}
