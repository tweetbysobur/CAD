import Link from "next/link";
import { Mark } from "./mascot";
import { Same } from "./moves";
import { Street } from "./street";

export function Entrance({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] bg-paper p-2.5 pt-[max(10px,env(safe-area-inset-top))] lg:grid-cols-[minmax(0,1.35fr)_minmax(420px,1fr)] lg:grid-rows-1">
      <Same name="street"><div className="plot h-[26dvh] min-h-44 rounded-[28px] lg:h-auto">
        <div className="absolute inset-0 -z-10 lg:hidden"><Street crop="883 565 1213 747" align="xMidYMax" /></div>
        <div className="absolute inset-0 -z-10 max-lg:hidden"><Street crop="760 0 1300 1400" align="xMidYMax" /></div>
        <Link href="/" className="on flex min-h-11 w-fit items-center gap-2.5 px-5 pt-4 text-lg font-semibold tracking-[-0.02em]"><Mark /> CAD</Link>
      </div></Same>
      <div className="arrive mx-auto w-full max-w-sm [--at:120ms] space-y-7 self-center px-3 py-9 pb-[max(36px,env(safe-area-inset-bottom))]">
        <div className="space-y-2"><h1 className="text-[clamp(34px,3.4vw,46px)] leading-none tracking-[-0.05em]">{title}</h1><p className="text-soft">{lead}</p></div>
        {children}
      </div>
    </main>
  );
}
