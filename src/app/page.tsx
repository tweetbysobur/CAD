import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { Idea } from "@/components/idea";
import { Mark, Mascot } from "@/components/mascot";
import { Same } from "@/components/moves";
import { Proof } from "@/components/proof";
import { Story } from "@/components/story";
import { House, Street } from "@/components/street";
import { signupNeedsCode } from "@/lib/auth";
import { limits } from "@/lib/limits";
import { currentUser } from "@/lib/session";

export const metadata: Metadata = { title: { absolute: "CAD, the agent that builds the way you build" }, description: "CAD learns from the projects you have already made, then writes your next app in the same way, so you never start from scratch." };

const PROMISE = "You already decided how you like to build. It is in every project you finished. CAD reads it there, so you never start from scratch.";

const WHO = [
  ["Solo builders", "Your next idea starts with your stack and your look already in place.", "20 640 560 640"],
  ["Hackathon builders", "You get a tested first version while you work on the idea.", "440 640 500 640"],
  ["Freelancers", "Each client project starts the way you made your best one.", "880 700 480 580"],
  ["Designers who code", "It studies your real screens, so new work carries your taste.", "1770 640 480 580"],
] as const;

const CHECKS = [
  ["The code is sound", "It runs the type check, the tests and the build, and reads every failure."],
  ["The app opens", "It uses the app in a real browser, on a phone and on a wide screen."],
  ["Your rules hold", "It reads the files against each rule you gave it, and fixes what breaks one."],
  ["The report is honest", "If something is still wrong after four rounds, the report says what."],
] as const;

const SAFE = [
  ["It only reads your repositories", "You choose which ones. CAD has no way to change them."],
  ["It keeps rules, not your code", "What it reads goes to the AI model it runs on. When the build ends, CAD drops it."],
  ["Your apps get their own computer", "A Fly.io Sprite that is yours alone, with no keys on it."],
] as const;

const questions = () => [
  ["What do I need to start?", "A GitHub username with a few finished public projects. CAD learns from those."],
  ["What if it learned something wrong?", "Your rules are one list in plain words. Correct or remove any of them, and the next build follows."],
  ["Can I show it a picture?", "Yes. Add up to four pictures of what you have in mind, and CAD works towards them."],
  ["Do I have to stay on the page?", "No. Close it and come back. CAD keeps working and saves every step. You can stop it at any time."],
  ["Who can open the app it builds?", "For now, only people in our Fly.io organisation. You can share a page with its pictures, files and test results with anyone."],
  ["What does it cost?", `Nothing. You can start ${limits().builds} new projects a day, and there is a daily total for everyone.`],
] as const;

export default async function Home() {
  const user = await currentUser(), code = signupNeedsCode();
  const action = user ? { href: "/overview", text: "Open CAD" } : { href: "/register", text: "Create your account" };
  const wide = "mx-auto w-full max-w-[1200px] px-5 sm:px-8";
  const title = "text-[clamp(34px,5vw,64px)] leading-[1] tracking-[-0.05em]";
  return (
    <div className="bg-paper pt-[env(safe-area-inset-top)]">
      <header className="sticky top-[max(20px,env(safe-area-inset-top))] z-20 mx-auto h-0 w-[min(660px,100%-40px)]">
        <div className="sheet flex items-center justify-between gap-3 rounded-[18px] p-1.5 pl-3">
          <Link href="/" className="flex min-h-11 items-center gap-2.5 text-lg font-semibold tracking-[-0.02em]"><Mark size={30} /> CAD</Link>
          <nav aria-label="Main" className="flex font-medium max-sm:hidden">{[["#how", "How it works"], ["#proof", "Rules"], ["#questions", "Questions"]].map(([href, text]) => <a key={href} href={href} className="flex min-h-11 items-center rounded-[10px] px-3.5 transition-colors duration-150 hover:bg-mat-pale">{text}</a>)}</nav>
          <Link href={user ? "/overview" : "/sign-in"} className="btn rounded-[12px]">{user ? "Open CAD" : "Sign in"}</Link>
        </div>
      </header>

      <main>
        <div className="p-2.5">
          <Same name="street">
            <section aria-labelledby="top" className="plot flex h-[calc(100svh-20px)] max-h-[1100px] min-h-[720px] flex-col items-center rounded-[28px] px-5 pt-[clamp(96px,11.5svh,150px)] text-center md:min-h-[calc(25vw+440px)]">
              <div className="absolute inset-0 -z-10"><Street first /></div>
              <h1 id="top" className="on text-[clamp(35px,10.4vw,46px)] leading-[0.96] tracking-[-0.055em] md:text-[clamp(52px,6.9vw,96px)]"><span className="arrive block">The agent that builds</span> <span className="arrive block text-mat-text [--at:90ms]">the way you build.</span></h1>
              <p className="on arrive mt-5 max-w-[44ch] text-[17px] leading-normal text-balance [--at:180ms] sm:text-xl sm:leading-normal">CAD learns from projects you have already made. Then it writes the next one your way.</p>
              <div className="on arrive mt-6 w-full [--at:270ms]"><Idea href={action.href} /></div>
              {!user && code && <p className="on mt-2.5 text-sm">You need an invite code.</p>}
            </section>
          </Same>
        </div>

        <section aria-label="What CAD is for" className={`${wide} py-[clamp(96px,18vh,200px)]`}>
          <p className="fill max-w-[21ch] text-[clamp(36px,6.4vw,88px)] leading-[1.02] font-semibold tracking-[-0.055em] text-balance">{PROMISE.split(" ").map((w, i) => <span key={i} style={{ "--i": i } as React.CSSProperties}>{w} </span>)}</p>
        </section>

        <section id="how" aria-labelledby="how-title">
          <h2 id="how-title" className="sr-only">How it works</h2>
          <Story panels={[
            <div key="work" className="mt-3 space-y-5">
              <p className="text-balance text-soft">Choose the projects you are proud of on GitHub.</p>
              <div className="grid grid-cols-2 gap-3">{[["rua", "RUA", 625], ["tansa", "TANSA", 519]].map(([file, name, h]) => <figure key={file} className="space-y-2"><img src={`/work/${file}.webp`} alt={`The front page of ${name}`} width={1000} height={h} className="aspect-square h-auto w-full rounded-[12px] object-cover ring-1 ring-line" /><figcaption className="font-medium">{name}</figcaption></figure>)}</div>
            </div>,
            <div key="rules" className="mt-3 space-y-5">
              <p className="text-balance text-soft">Your habits become short rules. You can change any of them.</p>
              <ul className="rows font-medium">{["Install packages with npm", "Keep fonts in the project", "Write commits as plain sentences", "Honour reduced motion"].map((r) => <li key={r} className="py-2.5">{r}</li>)}</ul>
            </div>,
            <div key="say" className="mt-3 space-y-5">
              <p className="text-balance text-soft">One sentence is enough. CAD opens your closest projects, then plans, writes and tests.</p>
              <p className="w-fit rounded-[16px] rounded-bl-[4px] bg-mat px-4 py-2.5 text-[17px] font-medium text-white">Build a booking app for a barber shop</p>
              <ul className="space-y-2.5 font-medium">{["Look at your past projects", "Write the booking rules, with tests", "Build the page and the owner's page", "Use it in a browser and fix what is wrong"].map((t) => <li key={t} className="flex items-center gap-3"><Icon name="tick" size={18} className="text-mat-text" />{t}</li>)}</ul>
            </div>,
            <div key="open" className="mt-3 space-y-5">
              <p className="text-balance text-soft">It runs on its own address. CAD has already used it in a browser.</p>
              <img src="/work/made.webp" alt="A booking app for a barber shop, built by CAD" width={1440} height={900} className="h-auto w-full rounded-[12px] ring-1 ring-line" />
            </div>,
          ]} />
        </section>

        <section id="proof" aria-labelledby="proof-title" className={`${wide} scroll-mt-20 space-y-10 py-24 sm:space-y-14 sm:py-36`}>
          <div className="rise grid items-end gap-x-10 gap-y-4 lg:grid-cols-[1.4fr_1fr]"><h2 id="proof-title" className={title}>It can show you <span className="text-mat-text">where it learned that.</span></h2><p className="max-w-[44ch] text-lg text-soft">A habit counts when at least two projects show it. A written rule counts when CAD finds the line. These four come from our own projects.</p></div>
          <div className="rise"><Proof /></div>
        </section>

        <section aria-labelledby="who-title" className={`${wide} space-y-10 pb-24 sm:space-y-14 sm:pb-36`}>
          <h2 id="who-title" className={`${title} rise max-w-[18ch]`}>For people who build <span className="text-mat-text">one project after another</span></h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-5 lg:grid-cols-4">
            {WHO.map(([name, text, crop]) => <li key={name} className="rise space-y-3.5"><div className="plot aspect-[4/5] rounded-[22px]"><House crop={crop} /></div><h3 className="text-lg leading-tight sm:text-[21px]">{name}</h3><p className="-mt-1.5 text-soft">{text}</p></li>)}
          </ul>
        </section>

        <section aria-labelledby="check-title" className="p-2.5">
          <div className="overflow-hidden rounded-[28px] bg-[#073d2d] text-white">
            <div className={`${wide} grid gap-x-16 gap-y-12 py-20 sm:py-32 lg:grid-cols-[1fr_1.1fr]`}>
              <div className="flex flex-col justify-between gap-10"><h2 id="check-title" className={`${title} rise max-w-[11ch]`}>It checks before it says done.</h2><div className="max-lg:hidden"><Mascot height={300} /></div></div>
              <ol className="self-end">
                {CHECKS.map(([name, text]) => (
                  <li key={name} className="rise flex gap-5 border-t border-white/20 py-6 last:border-b sm:py-7">
                    <svg viewBox="0 0 24 24" className="tick mt-1 size-7 shrink-0" fill="none" stroke="#8fd3b8" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12.500 9.500 18 20 6.500" pathLength={1} /></svg>
                    <div className="space-y-1.5"><h3 className="text-[clamp(22px,2.3vw,30px)] leading-tight tracking-[-0.04em]">{name}</h3><p className="max-w-[46ch] text-[17px] text-[#c4dfd4]">{text}</p></div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section aria-labelledby="safe-title" className={`${wide} grid gap-x-16 gap-y-12 py-24 sm:py-36 lg:grid-cols-[1fr_1.1fr]`}>
          <h2 id="safe-title" className={`${title} rise max-w-[10ch]`}>Your work <span className="text-mat-text">stays yours.</span></h2>
          <dl className="space-y-10">{SAFE.map(([name, text]) => <div key={name} className="rise space-y-2"><dt className="text-[clamp(22px,2.3vw,30px)] leading-tight font-semibold tracking-[-0.04em]">{name}</dt><dd className="max-w-[48ch] text-[17px] text-soft">{text}</dd></div>)}</dl>
        </section>

        <section id="questions" aria-labelledby="questions-title" className={`${wide} grid scroll-mt-20 gap-x-16 gap-y-10 pb-24 sm:pb-36 lg:grid-cols-[1fr_1.1fr]`}>
          <h2 id="questions-title" className={title}>Questions</h2>
          <div>
            {questions().map(([question, answer]) => (
              <details key={question} name="questions" className="answer group border-t border-line last:border-b">
                <summary className="flex min-h-18 list-none items-center justify-between gap-4 py-4 text-xl leading-snug font-semibold tracking-[-0.03em] transition-colors duration-150 hover:text-mat-text [&::-webkit-details-marker]:hidden">{question}<Icon name="plus" className="text-mat-text transition-transform duration-200 group-open:rotate-45" /></summary>
                <p className="max-w-[54ch] pb-6 text-[17px] text-soft">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="p-2.5">
        <div className="plot rounded-[28px]">
          <div className="absolute inset-0 -z-10"><Street built={1} /></div>
          <div className="on flex flex-col items-center px-5 pt-20 pb-[min(31vw,440px,42svh)] text-center max-sm:pb-[74vw] sm:pt-28">
            <h2 className="text-[clamp(40px,7vw,96px)] leading-[0.96] tracking-[-0.055em]">Put up your next one.</h2>
            <Link href={action.href} className="btn mt-8 min-h-13 rounded-[14px] px-7 text-[17px]">{action.text}</Link>
          </div>
          <div className="on m-2.5 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-[20px] bg-white px-5 py-4 sm:px-7">
            <p className="flex items-center gap-3 font-medium"><Mark size={30} /> Your workflow. Your way of building.</p>
            <nav aria-label="More" className="flex flex-wrap gap-x-6 font-medium"><a href="https://github.com/tweetbysobur/CAD" target="_blank" rel="noreferrer" className="flex min-h-11 items-center hover:text-mat-text">Code on GitHub</a><Link href={user ? "/overview" : "/sign-in"} className="flex min-h-11 items-center hover:text-mat-text">{user ? "Open CAD" : "Sign in"}</Link></nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
