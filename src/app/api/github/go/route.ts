import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { askGitHub, githubSignIn } from "@/lib/github-sign-in";

const TRIP = "cad_github";

/** Sends the person to GitHub. The cookie ties the answer to this browser. */
export async function GET() {
  if (!(await githubSignIn())) redirect("/sign-in");
  const state = randomBytes(24).toString("base64url"), verifier = randomBytes(32).toString("base64url");
  (await cookies()).set(TRIP, `${state}.${verifier}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/github", maxAge: 600 });
  redirect(await askGitHub(state, verifier));
}
