import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { Mark } from "@/components/mascot";
import { Street } from "@/components/street";
import { Tour } from "@/components/tour";
import { signupNeedsCode } from "@/lib/auth";
import { limits } from "@/lib/limits";
import { currentUser } from "@/lib/session";

export const metadata: Metadata = { title: { absolute: "CAD, the agent that builds the way you build" }, description: "CAD studies the projects you have already made, then builds your next app the same way from one sentence." };

const questions = () => [
  ["Who is CAD for?", "People who build one project after another on their own, such as solo builders, hackathon builders, freelancers and designers who code. You need a few finished projects on GitHub for it to learn from."],
  ["How does it know how I build?", "You choose some of your GitHub repositories. CAD looks for habits they share and for rules you wrote down. While it builds, it opens those projects again and works from your real files."],
  ["Does it change my repositories?", "No. It only reads the ones you choose, and it never pushes to them."],
  ["Does it keep my code?", "It keeps rules and links to the lines they came from. What it reads while building goes to the AI model it runs on, and CAD drops it when the build ends."],
  ["What if it learned something wrong?", "Your rules are one list in plain words, each with a link to its source. Correct or remove any of them, and the next build follows."],
  ["Where does my app run?", "On a Fly.io Sprite of your own, a small computer in the cloud. Nobody else's files or builds are on it."],
  ["What does it cost?", `Nothing. You can start ${limits().builds} new projects a day, and there is a daily total for everyone.`],
  ["Can I stop it?", "Yes, at any time. You can also close the page. It keeps working and saves every step."],
] as const;

export default async function Home() {
  const user = await currentUser(), code = signupNeedsCode();
  const action = user ? { href: "/overview", text: "Open CAD" } : { href: "/register", text: "Create your account" };
  const wide = "mx-auto w-full max-w-[1120px] px-5 sm:px-8";
  const title = "text-[clamp(34px,4.6vw,56px)] leading-[1.04] tracking-[-0.045em]";
  return (
    <div className="bg-paper p-2.5 pt-[max(10px,env(safe-area-inset-top))]">
      <div className="plot flex h-[calc(100dvh-20px)] max-h-[1100px] min-h-[790px] md:min-h-[calc(25vw+450px)] flex-col rounded-[28px]">
        <div className="absolute inset-0 -z-10"><Street first /></div>
        <header className="on grid grid-cols-[1fr_auto] items-center gap-4 px-5 pt-4 sm:px-8 sm:pt-5 md:grid-cols-[1fr_auto_1fr]">
          <Link href="/" className="flex min-h-11 w-fit items-center gap-2.5 text-lg font-semibold tracking-[-0.02em]"><Mark /> CAD</Link>
          <nav aria-label="Main" className="flex gap-7 font-medium max-md:hidden"><a href="#how" className="flex min-h-11 items-center hover:text-mat-text">How it works</a><a href="#questions" className="flex min-h-11 items-center hover:text-mat-text">Questions</a></nav>
          <Link href={user ? "/overview" : "/sign-in"} className="btn btn-white w-fit justify-self-end">{user ? "Open CAD" : "Sign in"}</Link>
        </header>
        <main className="on flex flex-col items-center px-5 pt-[clamp(28px,6.5dvh,76px)] text-center">
          <h1 className="text-[clamp(32px,10.2vw,42px)] md:text-[clamp(48px,6.6vw,84px)] leading-[0.98] tracking-[-0.055em]">The agent that builds <span className="block text-mat-text">the way you build.</span></h1>
          <p className="mt-5 max-w-[46ch] text-[17px] leading-normal sm:text-lg">CAD studies the projects you have already made. Then you type one sentence, and it builds a working app that looks like yours.</p>
          <Link href={action.href} className="btn mt-6 min-h-12 px-6 text-base">{action.text}</Link>
          {!user && code && <p className="mt-2.5 text-sm">You need an invite code.</p>}
        </main>
      </div>

      <section id="how" aria-labelledby="how-title" className={`${wide} scroll-mt-6 py-20 sm:py-28`}>
        <h2 id="how-title" className={title}><span className="text-mat-text">How it works,</span> from your repo to a running app</h2>
        <Tour />
      </section>

      <section id="questions" aria-labelledby="questions-title" className={`${wide} grid scroll-mt-6 gap-x-16 gap-y-10 pb-24 sm:pb-32 lg:grid-cols-[1fr_1.25fr]`}>
        <div className="flex flex-col gap-8">
          <h2 id="questions-title" className={title}><span className="text-mat-text">Common</span> questions</h2>
          <div className="plot min-h-64 flex-1 max-lg:hidden"><Street crop="117 584 989 709" built={0} align="xMidYMid" /></div>
        </div>
        <div className="border-t border-mat">
          {questions().map(([question, answer]) => (
            <details key={question} className="group border-b border-mat">
              <summary className="flex min-h-15 list-none items-center justify-between gap-4 py-4 text-lg leading-snug font-semibold tracking-[-0.02em] [&::-webkit-details-marker]:hidden">{question}<Icon name="plus" className="text-mat-text transition-transform duration-200 group-open:rotate-45" /></summary>
              <p className="max-w-[58ch] pb-6 text-soft">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="plot rounded-[28px]">
        <div className="absolute inset-0 -z-10"><Street built={1} /></div>
        <div className="on flex flex-col items-center px-5 pt-20 pb-[min(40vw,560px)] text-center max-sm:pb-[78vw]">
          <h2 className="text-[clamp(36px,5.4vw,68px)] leading-[1] tracking-[-0.05em]">Put up your next one.</h2>
          <Link href={action.href} className="btn mt-7 min-h-12 px-6 text-base">{action.text}</Link>
        </div>
        <div className="on m-2.5 grid gap-x-10 gap-y-7 rounded-[20px] bg-white p-6 sm:p-8 md:grid-cols-[1.6fr_1fr_1fr]">
          <div className="space-y-3"><p className="flex items-center gap-2.5 text-lg font-semibold tracking-[-0.02em]"><Mark /> CAD</p><p className="max-w-[34ch] text-soft">Your workflow. Your way of building.</p></div>
          <nav aria-label="CAD" className="flex flex-col items-start"><h3 className="mb-1 text-base">CAD</h3><a href="#how" className="py-1.5 text-soft hover:text-mat-text">How it works</a><a href="#questions" className="py-1.5 text-soft hover:text-mat-text">Questions</a></nav>
          <nav aria-label="Account" className="flex flex-col items-start"><h3 className="mb-1 text-base">Account</h3>{user ? <Link href="/overview" className="py-1.5 text-soft hover:text-mat-text">Open CAD</Link> : <><Link href="/register" className="py-1.5 text-soft hover:text-mat-text">Create your account</Link><Link href="/sign-in" className="py-1.5 text-soft hover:text-mat-text">Sign in</Link></>}</nav>
        </div>
      </footer>
    </div>
  );
}
