import { redirect } from "next/navigation";
import Link from "next/link";
import { Entrance } from "@/components/entrance";
import { GitHubButton, RegisterForm } from "@/components/forms";
import { signupNeedsCode } from "@/lib/auth";
import { githubSignIn } from "@/lib/github-sign-in";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Create your account" };
export default async function Page() {
  if (await currentUser()) redirect("/overview");
  const needsCode = signupNeedsCode();
  return (
    <Entrance title="Create your account" lead="Next, you show CAD some of your work and it learns how you build.">
      {(await githubSignIn()) && !needsCode ? (
        <div className="space-y-5">
          <GitHubButton>Continue with GitHub</GitHubButton>
          <p className="text-soft">CAD sees your public profile and nothing else. It cannot change anything on GitHub.</p>
          <p className="text-soft">Have an account? <Link href="/sign-in" className="text-mat-text underline">Sign in</Link></p>
        </div>
      ) : <RegisterForm needsCode={needsCode} />}
    </Entrance>
  );
}
