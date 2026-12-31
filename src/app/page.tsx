import type { Metadata } from "next";
import Link from "next/link";
import { Mark, Mascot } from "@/components/mascot";
import { Trace } from "@/components/trace";
import { signupNeedsCode } from "@/lib/auth";
import { currentUser } from "@/lib/session";

export const metadata: Metadata = { title: { absolute: "CAD, the agent that builds the way you build" }, description: "CAD reads the projects you have already made, learns your habits, and builds your next app the same way." };

const STEPS = [
  ["Show CAD your work", "Choose some of your GitHub repositories. CAD looks for habits they share and for rules you wrote down yourself."],
  ["Check what it learned", "You get a list of rules in plain words. Each one links to the line it came from. Correct or remove any of them."],
  ["Say what you want", "Type one sentence. CAD plans the app, writes it, runs it, opens it in a browser and fixes the problems it finds."],
] as const;
const FACTS = [
  ["It reads your GitHub and never changes it.", "You choose which repositories it opens."],
  ["It keeps rules and links, not your code.", "To find written rules, it sends your guideline files to the AI model it runs on."],
  ["Your apps are built on a machine of your own.", "Nobody else's files or builds are on it."],
  ["You can leave while it works.", "It keeps going, saves every step, and you can stop it at any time."],
] as const;

export default async function Home() {
  const [user, code] = await Promise.all([currentUser(), signupNeedsCode()]);
  const start = user ? <Link href="/overview" className="btn px-6">Open CAD</Link> : <Link href="/register" className="btn px-6">Create your account</Link>;
  const wide = "mx-auto max-w-6xl px-5 sm:px-8";
  return (
    <div className="bg-paper">
      <header className={`${wide} flex items-center justify-between pt-[max(12px,env(safe-area-inset-top))] pb-3`}>
        <Link href="/" className="flex min-h-11 items-center gap-2.5 text-lg font-semibold"><Mark /> CAD</Link>
        {!user && <Link href="/sign-in" className="btn btn-text -mr-2.5 min-h-11">Sign in</Link>}
      </header>
      <main>
        <section className={`${wide} pt-10 pb-20 sm:pt-16 sm:pb-24`}>
          <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1.2fr_1fr]">
            <h1 className="max-w-[15ch] text-[clamp(36px,5vw,56px)] leading-[1.06] tracking-[-0.035em]">The agent that builds the way you build.</h1>
            <div className="space-y-6">
              <p className="max-w-[46ch] text-lg text-soft lg:pt-1.5">CAD reads the projects you have already made and learns your habits. Then you type one sentence, and it builds a working app your way.</p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">{start}{!user && code && <span className="text-soft">You need an invite code for now.</span>}</div>
            </div>
          </div>
          <div className="mt-8 lg:mt-4"><Trace /></div>
        </section>

        <section className="border-t border-line bg-desk">
          <div className={`${wide} py-20 sm:py-24`}>
            <div className="grid gap-x-16 gap-y-5 lg:grid-cols-[1.2fr_1fr]">
              <h2 className="max-w-[20ch] text-[clamp(28px,3.4vw,40px)] leading-[1.1] tracking-[-0.03em]">&ldquo;build a landing page for crypto wallet app&rdquo;</h2>
              <p className="max-w-[46ch] text-lg text-soft">That was the whole request. This is what CAD made of it, in 9 minutes of work. It chose the name, drew the mark, and checked it on a phone and a wide screen.</p>
            </div>
            <div className="mt-10 flex items-start gap-3 sm:gap-6">
              <img src="/build-wide.jpg" width={1280} height={704} style={{ flex: "1.818" }} alt="Coin purse, the page CAD built, on a wide screen: a headline, an email form and an example balance" className="h-auto w-0 min-w-0 rounded-lg" />
              <img src="/build-phone.jpg" width={393} height={852} style={{ flex: "0.461" }} alt="The same page on a phone" className="max-sm:hidden h-auto w-0 min-w-0 rounded-lg" />
            </div>
          </div>
        </section>

        <section className={`${wide} py-20 sm:py-24`}>
          <h2 className="text-[clamp(28px,3.4vw,40px)] leading-[1.1] tracking-[-0.03em]">Three steps to your first app</h2>
          <ol className="mt-10 grid gap-x-10 gap-y-9 border-line md:grid-cols-3 md:border-t">
            {STEPS.map(([title, text]) => (
              <li key={title} className="relative space-y-2 border-l border-line pl-6 md:border-l-0 md:pt-7 md:pl-0">
                <span aria-hidden="true" className="absolute top-1.5 -left-[6px] size-[11px] rounded-full bg-mat-text md:-top-[6px] md:left-0" />
                <h3 className="text-lg">{title}</h3><p className="max-w-[40ch] text-soft">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t border-line">
          <div className={`${wide} grid gap-x-16 gap-y-8 py-20 sm:py-24 lg:grid-cols-[1fr_1.2fr]`}>
            <h2 className="max-w-[16ch] text-[clamp(28px,3.4vw,40px)] leading-[1.1] tracking-[-0.03em]">What CAD can and cannot touch</h2>
            <ul className="divide-y divide-line">
              {FACTS.map(([claim, detail]) => <li key={claim} className="space-y-1 py-5 first:pt-0 last:pb-0"><p className="text-lg leading-snug font-medium">{claim}</p><p className="text-soft">{detail}</p></li>)}
            </ul>
          </div>
        </section>
      </main>
      <footer className="overflow-hidden bg-[#0b6b4f] text-white">
        <div className={`${wide} flex flex-wrap items-center justify-between gap-6 pt-16`}>
          <p className="text-[clamp(24px,2.6vw,32px)] leading-tight font-semibold tracking-[-0.02em]">Your workflow.<br />Your way of building.</p>
          <Link href={user ? "/overview" : "/register"} className="btn bg-white px-6 text-[#0b6b4f] hover:bg-[#e4f1eb]">{user ? "Open CAD" : "Create your account"}</Link>
        </div>
        <div className={`${wide} mt-10 flex items-end gap-[3vw]`} aria-hidden="true">
          <span className="-mb-[0.13em] text-[clamp(130px,30vw,400px)] leading-[0.8] font-semibold tracking-[-0.06em]">CAD</span>
          <span className="w-[clamp(56px,13vw,170px)] shrink-0 [&>svg]:h-auto [&>svg]:w-full"><Mascot height={236} /></span>
        </div>
      </footer>
    </div>
  );
}
