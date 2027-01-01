"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { apply, type Part, type Turn } from "@/lib/turn";
import { Icon } from "./icons";
import { forgetIdea, keptIdea } from "./idea";
import { Street } from "./street";

const EVENTS = ["rules", "text", "retry", "tool_start", "tool_end", "end"];

const MOST = 4;
/** Phone photos are huge, so the page makes them small before it sends them. */
async function shrink(file: File): Promise<string> {
  const image = await createImageBitmap(file), scale = Math.min(1, 1600 / image.width, 4000 / image.height);
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
  const brush = canvas.getContext("2d")!;
  brush.fillStyle = "#fff"; brush.fillRect(0, 0, canvas.width, canvas.height); brush.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}

type Step = { title: string; status: string };

export function Conversation({ id, initial, projectId, opens = false, result, plan = [] }: { /** The steps of the open project, as they stood when the page loaded. */ plan?: Step[]; /** What there is to show for it, once CAD stops working. */ result?: React.ReactNode; id?: string; initial: Turn[]; projectId?: string; /** Go to the conversation's own page once it starts. */ opens?: boolean }) {
  const router = useRouter();
  const [turns, setTurns] = useState(initial);
  const [conversationId, setConversationId] = useState(id);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false);
  const [pictures, setPictures] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const chooser = useRef<HTMLInputElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const following = turns.find((t) => t.status === "running")?.id;

  useEffect(() => {
    if (!following) return;
    const source = new EventSource(`/api/runs/${following}/events`);
    for (const type of EVENTS) {
      source.addEventListener(type, (e) => {
        const data = JSON.parse(e.data);
        setTurns((all) => all.map((t) => (t.id === following ? apply(t, { type, data }) : t)));
        if (type === "end") source.close();
        // The plan on this page comes from the server, so ask again when CAD changed it.
        if (type === "end" || (type === "tool_end" && /^(Adding \d+ step|Step \d+:)/.test(data.label ?? ""))) router.refresh();
      });
    }
    return () => {
      source.close();
      // A new listener replays the run from its start.
      setTurns((all) => all.map((t) => (t.id === following && t.status === "running" ? { ...t, rules: [], parts: [] } : t)));
    };
  }, [following, router]);

  useEffect(() => {
    // Someone at the top is watching the house and the plan. Only a reader who went down to the log is taken along.
    const near = window.scrollY > 80 && document.documentElement.scrollHeight - window.innerHeight - window.scrollY < 240;
    if (turns.length && near) foot.current?.scrollIntoView({ block: "end" });
  }, [turns]);

  // What this person typed on the front page, before they had an account.
  useEffect(() => { if (opens) setText((now) => now || keptIdea()); }, [opens]);

  async function attach(files: Iterable<File>) {
    const chosen = [...files].filter((f) => f.type.startsWith("image/"));
    if (!chosen.length) return;
    setProblem(pictures.length + chosen.length > MOST ? `You can send ${MOST} pictures at a time.` : "");
    const made = await Promise.all(chosen.slice(0, MOST - pictures.length).map((f) => shrink(f).catch(() => null)));
    if (made.includes(null)) setProblem("One picture could not be opened. Use a JPEG, PNG or WebP.");
    setPictures((now) => [...now, ...made.filter((p) => p !== null)].slice(0, MOST));
  }

  async function send() {
    const instruction = text.trim();
    if (!instruction || following || sending) return;
    setSending(true);
    setProblem("");
    try {
      const response = await fetch("/api/runs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ instruction, pictures: pictures.map((p) => p.split(",")[1]), conversationId, projectId: conversationId ? undefined : projectId }) });
      const reply = await response.json();
      if (!response.ok) return setProblem(reply.problem);
      if (opens) forgetIdea();
      if (opens) return router.push(`/workspace/${reply.conversationId}`);
      setText("");
      setPictures([]);
      setConversationId(reply.conversationId);
      setTurns((all) => [...all, { id: reply.id, instruction, status: "running", error: null, rules: [], parts: [], pictures }]);
      window.history.replaceState(null, "", `/workspace/${reply.conversationId}`);
      requestAnimationFrame(() => foot.current?.scrollIntoView({ block: "end" }));
    } catch {
      setProblem("CAD could not be reached. Check your connection and send it again.");
    } finally {
      setSending(false);
    }
  }

  const live = following ? progress(plan, turns.at(-1)!) : undefined;
  return (
    <div className={opens ? "" : "space-y-10"}>
      {!following && result}
      {live && (
        <section aria-label="How far CAD is" className={plan.length ? "grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:gap-8" : ""}>
          <div className="plot flex min-h-72 flex-col items-start justify-between gap-4 rounded-[24px] p-4 sm:min-h-96 sm:p-5">
            <div className={`absolute inset-0 -z-10 ${plan.length ? "" : "sm:hidden"}`}><Street crop="1135 472 840 840" built={live.total ? live.done / live.total : 0} walking /></div>
            {!plan.length && <div className="absolute inset-0 -z-10 max-sm:hidden"><Street crop="388 547 1773 747" built={0} walking align="xMidYMid" /></div>}
            <div role="status" className="on sheet max-w-full space-y-0.5 px-4 py-3 sm:max-w-md sm:px-5">
              <p className="text-lg font-semibold tracking-[-0.02em]">{!live.total ? "Getting started" : live.done === live.total ? "Working on your change" : `${live.done} of ${live.total} steps done`}</p>
              <p key={live.now} className="settle truncate text-soft">{live.now}</p>
            </div>
            <div className="on flex flex-wrap items-center gap-x-3 gap-y-2"><button type="button" className="btn btn-white" onClick={() => void fetch(`/api/runs/${following}/stop`, { method: "POST" })}>Stop</button><span className="sheet rounded-[10px] px-3 py-2 text-sm">You can close this page. CAD keeps going.</span></div>
          </div>
          {plan.length > 0 && (
            <ol className="rows self-center" aria-label="The plan">
              {plan.map((s, i) => { const done = live.finished.has(String(i + 1)), next = !done && !plan.slice(0, i).some((_, k) => !live.finished.has(String(k + 1)));
                return (
                  <li key={i} className={`flex items-start gap-3 py-2.5 transition-colors duration-300 ${done ? "text-soft" : next ? "font-medium" : "text-soft"}`}>
                    <svg viewBox="0 0 24 24" className="mt-0.5 size-5 shrink-0" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" strokeWidth="1.75" className={`transition-colors duration-300 ${done ? "fill-mat stroke-mat" : next ? "stroke-mat" : "stroke-line"}`} /><path d="M7.500 12.500 10.800 15.600 16.500 9" pathLength={1} strokeWidth="2.200" stroke="#fff" style={{ strokeDasharray: 1, strokeDashoffset: done ? 0 : 1, transition: "stroke-dashoffset 320ms var(--ease-move) 120ms" }} />{next && <circle cx="12" cy="12" r="4" className="fill-mat" />}</svg>
                    <span className="min-w-0">{s.title}<span className="sr-only">{done ? ", done" : next ? ", now" : ""}</span></span>
                  </li>); })}
            </ol>
          )}
        </section>
      )}
      {turns.map((t) => <TurnView key={t.id} turn={t} />)}
      {!following && <form onSubmit={(e) => { e.preventDefault(); void send(); }} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void attach(e.dataTransfer.files); }}
        className={`sheet p-2.5 text-left focus-within:ring-2 focus-within:ring-mat ${over ? "ring-2 ring-mat" : "ring-1 ring-line"} ${opens ? "" : "sticky bottom-[max(16px,env(safe-area-inset-bottom))]"}`}>
        {pictures.length > 0 && (
          <ul className="flex flex-wrap gap-2 px-1 pt-1 pb-2.5" aria-label="Pictures you send along">{pictures.map((p, i) => (
            <li key={i} className="relative"><img src={p} alt={`Picture ${i + 1}`} className="size-20 rounded-[10px] object-cover object-top" />
              <button type="button" aria-label={`Take out picture ${i + 1}`} onClick={() => setPictures((now) => now.filter((_, k) => k !== i))} className="absolute top-0 right-0 grid size-8 place-items-center rounded-tr-[10px] rounded-bl-[10px] bg-ink text-white hover:bg-mat"><Icon name="close" size={16} /></button></li>))}
          </ul>
        )}
        <div className="flex items-end gap-1.5">
        <input ref={chooser} type="file" accept="image/*" multiple hidden onChange={(e) => { void attach(e.target.files ?? []); e.target.value = ""; }} />
        <button type="button" aria-label="Add pictures of what you have in mind" title="Add pictures of what you have in mind" onClick={() => chooser.current?.click()} className="grid size-11 shrink-0 place-items-center rounded-[10px] text-mat-text hover:bg-mat-pale"><Icon name="picture" size={22} /></button>
        <label htmlFor="instruction" className="sr-only">{opens ? "What do you want to build?" : "Tell CAD what to do"}</label>
        <textarea id="instruction" rows={opens ? 2 : 1} maxLength={8000} value={text} onChange={(e) => setText(e.target.value)}
          onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); void attach(e.clipboardData.files); } }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); void send(); } }}
          placeholder={opens ? "Describe your app" : turns.length ? "Ask for a change" : "Tell CAD what to do"} className="field-sizing-content max-h-60 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-1.5 py-2.5 text-[17px] leading-snug outline-none" />
        <button className="btn shrink-0" disabled={!text.trim() || sending}>{opens ? (sending ? "Starting" : "Build it") : "Send"}</button>
        </div>
      </form>}
      <p role="alert" className="mt-2 text-bad empty:hidden">{problem}</p>
      {!opens && <div ref={foot} />}
    </div>
  );
}

/** How far the build is: what the page knew when it loaded, brought up to date by what CAD did since. */
function progress(plan: Step[], turn: Turn) {
  const labels = turn.parts.flatMap((p) => (p.type === "tool" && p.state !== "failed" ? [p.label] : []));
  const added = labels.reduce((n, l) => n + Number(/^Adding (\d+) steps?/.exec(l)?.[1] ?? 0), 0);
  const done = new Set(labels.flatMap((l) => /^Step (\d+): done/.exec(l)?.[1] ?? []));
  plan.forEach((s, i) => s.status === "done" && done.add(String(i + 1)));
  const last = turn.parts.findLast((p) => p.type === "tool");
  const total = Math.max(plan.length, added);
  return { total, finished: done, done: Math.min(done.size, total), now: last?.type === "tool" ? last.label : "Reading your request" };
}

function PartView({ part: p }: { part: Part }) {
  if (p.type === "text") return <div className="prose text-base max-w-prose wrap-anywhere"><Markdown>{p.text}</Markdown></div>;
  return (
    <div className="flex items-start gap-3 text-sm">
      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${p.state === "failed" ? "bg-bad" : p.state === "ok" ? "bg-mat-text" : "bg-edge"}`} />
      <span className="min-w-0 flex-1 wrap-anywhere">{p.label}{p.state === "running" && <span className="text-soft">, in progress</span>}{p.state === "failed" && <span className="text-bad">. Failed: {p.problem}</span>}
        {p.detail && <details className="answer mt-1"><summary className="more">Output</summary><pre className="mt-2 max-h-80 overflow-auto rounded-[10px] bg-desk p-3 font-mono text-xs whitespace-pre-wrap">{p.detail}</pre></details>}
      </span>
    </div>
  );
}

function TurnView({ turn }: { turn: Turn }) {
  // Once CAD is done, its answer is what matters. The way there is one tap away.
  const lastAct = turn.parts.findLastIndex((p) => p.type === "tool");
  const settled = turn.status !== "running" && lastAct > 3;
  const log = settled ? turn.parts.slice(0, lastAct + 1) : [], shown = settled ? turn.parts.slice(lastAct + 1) : turn.parts;
  const acts = log.filter((p) => p.type === "tool").length;
  return (
    <article className="space-y-4">
      <h2 className="w-fit max-w-prose rounded-[16px] rounded-bl-[4px] bg-mat px-4 py-2.5 text-[17px] leading-snug font-medium tracking-[-0.01em] whitespace-pre-wrap text-white wrap-anywhere">{turn.instruction}</h2>
      {Boolean(turn.pictures?.length) && <ul className="flex flex-wrap gap-2" aria-label="Pictures you sent">{turn.pictures!.map((p, i) => <li key={i}><a href={p} target="_blank" rel="noreferrer"><img src={p} alt={`Picture ${i + 1} you sent`} className="size-36 rounded-[12px] object-cover object-top" /></a></li>)}</ul>}
      {turn.rules.length > 0 && (
        <details className="answer text-[15px] text-soft">
          <summary className="more">Working from {turn.rules.length} of your rules</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">{turn.rules.map((r) => <li key={r.id}>{r.statement}</li>)}</ul>
          <Link href="/profile" className="mt-2 inline-block text-mat-text underline">Correct a rule</Link>
        </details>
      )}
      {log.length > 0 && (
        <details className="answer text-[15px]">
          <summary className="more">See the {acts} things CAD did</summary>
          <div className="mt-4 space-y-4 border-l border-line pl-4">{log.map((p, i) => <PartView key={i} part={p} />)}</div>
        </details>
      )}
      {shown.map((p, i) => <PartView key={i} part={p} />)}
      {turn.status === "failed" && <p className="text-bad">This run failed. {turn.error}</p>}
      {turn.status === "stopped" && <p className="text-soft">You stopped this run.</p>}
    </article>
  );
}
