import type { Evidence } from "@/lib/rules";

export function Sources({ evidence }: { evidence: Evidence[] }) {
  return (
    <p className="flex flex-wrap gap-x-4 text-sm text-soft">
      {evidence.slice(0, 4).map((e, i) => e.url ? <a key={i} href={e.url} target="_blank" rel="noreferrer" className="text-mat-text underline wrap-anywhere">{e.label}</a> : <span key={i}>{e.label}</span>)}
    </p>
  );
}
