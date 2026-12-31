import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Conversation } from "@/components/conversation";
import { one } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { transcript } from "@/lib/transcript";

export const metadata = { title: "Workspace" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const talk = z.uuid().safeParse(id).success
    ? await one<{ project_id: string | null; name: string | null }>("SELECT c.project_id, p.name FROM conversations c LEFT JOIN projects p ON p.id = c.project_id WHERE c.id = $1 AND c.user_id = $2", [id, user.id])
    : undefined;
  if (!talk) notFound();
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl">{talk.project_id ? <Link href={`/projects/${talk.project_id}`} className="hover:underline">{talk.name}</Link> : "Your request"}</h1>
        <Link href="/overview" className="btn btn-quiet">Build something new</Link>
      </div>
      <Conversation key={id} id={id} initial={await transcript(user.id, id)} />
    </div>
  );
}
