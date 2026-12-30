import { Mark, MatScene } from "./mascot";

export function Entrance({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.15fr_1fr]">
      <section className="flex flex-col bg-[#e4f1eb] text-[#111a16]">
        <div className="space-y-5 px-6 pt-[max(56px,calc(env(safe-area-inset-top)+24px))] pb-6 sm:px-10 lg:px-14">
          <p className="flex items-center gap-2.5 text-lg font-semibold"><Mark /> CAD</p>
          <p className="max-w-[15ch] text-[clamp(30px,4.4vw,52px)] leading-[1.04] font-semibold tracking-[-0.035em]">Your workflow. Your way of building.</p>
        </div>
        <MatScene className="mt-auto h-56 w-full sm:h-72 lg:h-[52vh]" />
      </section>
      <section className="flex items-center justify-center bg-paper px-6 py-10">
        <div className="w-full max-w-sm space-y-6"><h1>{title}</h1>{children}</div>
      </section>
    </main>
  );
}
