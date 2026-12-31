"use client";
import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";

const KEY = "cad-idea";
/** What someone typed on the front page waits here until they have an account. It stays in their browser. */
export function keptIdea(): string { try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; } }
export function forgetIdea() { try { localStorage.removeItem(KEY); } catch { /* Nothing was kept. */ } }

export function Idea({ href }: { href: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  return (
    <form className="sheet mx-auto flex w-full max-w-[560px] items-center gap-2 rounded-[18px] p-2 pl-3.5 text-left focus-within:ring-2 focus-within:ring-mat sm:pl-5" onSubmit={(e) => {
      e.preventDefault();
      if (text.trim()) try { localStorage.setItem(KEY, text.trim()); } catch { /* The next page asks again. */ }
      startTransition(() => router.push(href));
    }}>
      <label htmlFor="idea" className="sr-only">What do you want to build?</label>
      <input id="idea" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} autoComplete="off" placeholder="Describe your app" className="min-h-12 min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-soft" />
      <button className="btn min-h-12 shrink-0 rounded-[12px] px-4 text-base sm:px-5">Build it</button>
    </form>
  );
}
