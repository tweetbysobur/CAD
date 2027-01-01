import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError, enterWithGitHub } from "@/lib/auth";
import { whoIs } from "@/lib/github-sign-in";
import { currentUser, startSession } from "@/lib/session";
import { hush, say } from "@/lib/say";

/** GitHub sends the person back here, with a code that works once. */
export async function GET(request: Request) {
  const given = new URL(request.url).searchParams, jar = await cookies();
  const [state, verifier] = (jar.get("cad_github")?.value ?? "").split(".");
  jar.delete({ name: "cad_github", path: "/api/github" });
  const current = await currentUser();
  const home = current ? "/account" : "/sign-in";
  const code = given.get("code");
  if (!state || !verifier || given.get("state") !== state) redirect(await say(home, "That sign-in did not start here, or it took too long. Try again."));
  if (!code) redirect(await say(home, "You did not finish on GitHub, so nothing changed."));
  try {
    const user = await enterWithGitHub(await whoIs(code, verifier), current);
    if (!current) await startSession(user.id);
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    redirect(await say(home, error.message));
  }
  await hush();
  redirect(current ? "/account" : "/overview");
}
