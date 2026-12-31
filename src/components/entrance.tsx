import Link from "next/link";
import { Mark } from "./mascot";
import { Trace } from "./trace";

export function Entrance({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh bg-paper lg:grid-cols-[1fr_1.1fr]">
      <section className="flex flex-col px-6 pt-[max(12px,env(safe-area-inset-top))] pb-10 sm:px-10">
        <Link href="/" className="flex min-h-11 w-fit items-center gap-2.5 text-lg font-semibold"><Mark /> CAD</Link>
        <div className="mx-auto my-auto w-full max-w-sm space-y-7 py-10">
          <div className="space-y-2"><h1>{title}</h1><p className="text-soft">{lead}</p></div>
          {children}
        </div>
      </section>
      <section aria-label="How CAD carries your habits into new code" className="hidden items-center justify-center border-l border-line bg-desk px-10 py-10 lg:flex">
        <div className="w-full max-w-lg"><Trace stacked /></div>
      </section>
    </main>
  );
}
