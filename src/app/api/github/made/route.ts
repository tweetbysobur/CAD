import { redirect } from "next/navigation";
import { AuthError } from "@/lib/auth";
import { keepApp } from "@/lib/github-sign-in";
import { isOwner } from "@/lib/learn/learn";
import { hush, say } from "@/lib/say";
import { requireUser, sessionMark } from "@/lib/session";

/** GitHub made the sign-in app and sends the owner back here. */
export async function GET(request: Request) {
  const user = await requireUser(), given = new URL(request.url).searchParams, code = given.get("code");
  if (!(await isOwner(user.id)) || !code || given.get("state") !== (await sessionMark())) redirect(await say("/account", "That did not start here. Press the button again."));
  try {
    await keepApp(code);
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    redirect(await say("/account", error.message));
  }
  await hush();
  redirect("/account");
}
