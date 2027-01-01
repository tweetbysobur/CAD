"use client";
import { useState } from "react";

const RUA = "https://github.com/tweetbysobur/RUA/blob/a3e69beb88bd5a2a9756083276407f479ea89566", TANSA = "https://github.com/tweetbysobur/TANSA/blob/4cf5db6dc782fe39d65a5de81fc0d45a400b4693";
/** Rules CAD really learned from two projects of ours, and the lines it learned them from. */
const RULES = [
  { rule: "Move only transform and opacity, and honour reduced motion.", from: "RUA, docs/brand/README.md", url: `${RUA}/docs/brand/README.md?plain=1#L88`, line: 88, code: ["## Motion", "", "Tokens: `--fast` 150ms, `--medium` 250ms, `--match` 320ms. […] Only transform, opacity and clip-path move."] },
  { rule: "Keep fonts in the project.", from: "RUA, docs/brand/README.md", url: `${RUA}/docs/brand/README.md?plain=1#L69`, line: 69, code: ["- Inter: longer explanations on the landing page.", "- Geist Mono: addresses, hashes, contract IDs and code.", "- All three are self hosted from `@fontsource-variable` packages."] },
  { rule: "Do not add a package when a simple file will do.", from: "RUA, docs/decisions.md", url: `${RUA}/docs/decisions.md?plain=1#L20`, line: 20, code: ["| D-13 | One script starts everything | Fewer moving parts |", "| D-14 | Merchant store as JSON file with atomic rename | No extra dependency |"] },
  { rule: "Keep TypeScript strict.", from: "TANSA, tsconfig.json", url: `${TANSA}/tsconfig.json#L11`, line: 11, code: ['"module": "esnext",', '"moduleResolution": "bundler",', '"strict": true,'] },
] as const;

export function Proof() {
  const [at, setAt] = useState(0);
  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-[1fr_1.15fr] lg:gap-10">
      <ul className="relative">
        {RULES.map((r, i) => (
          <li key={r.rule} className="border-b border-line first:border-t">
            <button type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={`flex min-h-20 w-full items-center gap-4 py-4 text-left text-[clamp(19px,1.9vw,24px)] leading-tight font-semibold tracking-[-0.03em] transition-colors duration-200 ${i === at ? "text-ink" : "text-soft hover:text-mat-text"}`}>
              <span className={`size-2.5 shrink-0 rounded-full transition-[background-color,transform] duration-200 ${i === at ? "bg-mat" : "scale-75 bg-line"}`} /><span className="text-balance">{r.rule}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="grid min-h-72 rounded-[24px] bg-[#073d2d] p-5 text-white sm:p-8">
        {RULES.map((r, i) => (
          <div key={r.rule} inert={i !== at} className={`panel col-start-1 row-start-1 flex flex-col justify-between gap-8 ${i === at ? "here" : i < at ? "past" : ""}`}>
            <pre className="font-mono text-[13px] leading-relaxed whitespace-pre-wrap sm:text-sm">{r.code.map((c, k) => {
              const last = k === r.code.length - 1;
              return <span key={k} className={`-mx-2 flex gap-4 rounded-[8px] px-2 py-1 ${last ? "bg-[#bfe6d5] text-[#062b20]" : "text-[#a9cdbf]"}`}><span className="w-6 shrink-0 text-right tabular-nums">{r.line - r.code.length + 1 + k}</span><span className="min-w-0 wrap-anywhere">{c}</span></span>;
            })}</pre>
            <a href={r.url} target="_blank" rel="noreferrer" className="flex min-h-11 w-fit items-center font-medium underline underline-offset-4 hover:text-[#bfe6d5]">{r.from}, line {r.line}</a>
          </div>
        ))}
      </div>
    </div>
  );
}
