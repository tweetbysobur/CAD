import { redirect } from "next/navigation";
import { Entrance } from "@/components/entrance";
import { GitHubButton, SignInForm } from "@/components/forms";
import { githubSignIn } from "@/lib/github-sign-in";
import { said } from "@/lib/say";
import { currentUser } from "@/lib/session";

export const metadata = { title: "Sign in" };
export default async function Page() {
  if (await currentUser()) redirect("/overview");
  const problem = await said();
  return (
    <Entrance title="Sign in" lead="Your rules and projects are where you left them.">
      {problem && <p role="alert" className="text-bad">{problem}</p>}
      {(await githubSignIn()) ? (
        <div className="space-y-5">
          <GitHubButton>Continue with GitHub</GitHubButton>
          <p className="text-soft">New here? The same button makes your account. CAD sees your public profile and nothing else.</p>
          <details className="answer"><summary className="more">Use email and password</summary><div className="pt-3"><SignInForm join={false} /></div></details>
        </div>
      ) : <SignInForm />}
    </Entrance>
  );
}
