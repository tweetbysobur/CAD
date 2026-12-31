"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { apply, type Part, type Turn } from "@/lib/turn";
import { Street } from "./street";

const EVENTS = ["rules", "text", "retry", "tool_start", "tool_end", "end"];

type Step = { title: string; status: string };

export function Conversation({ id, initial, projectId, opens = false, result, plan = [] }: { /** The steps of the open project, as they stood when the page loaded. */ plan?: Step[]; /** What there is to show for it, once CAD stops working. */ result?: React.ReactNode; id?: string; initial: Turn[]; projectId?: string; /** Go to the conversation's own page once it starts. */ opens?: boolean }) {
  const router = useRouter();
  const [turns, setTurns] = useState(initial);
  const [conversationId, setConversationId] = useState(id);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false);
  const foot = useRef<HTMLDivElement>(null);
  const following = turns.find((t) => t.status === "running")?.id;

  useEffect(() => {
    if (!following) return;
    const source = new EventSource(`/api/runs/${following}/events`);
    for (const type of EVENTS) {
      source.addEventListener(type, (e) => {
        const data = JSON.parse(e.data);
        setTurns((all) => all.map((t) => (t.id === following ? apply(t, { type, data }) : t)));
        if (type === "end") { source.close(); router.refresh(); }
      });
    }
    return () => {
      source.close();
      // A new listener replays the run from its start.
      setTurns((all) => all.map((t) => (t.id === following && t.status === "running" ? { ...t, rules: [], parts: [] } : t)));
    };
  }, [following, router]);

  useEffect(() => {
    const near = document.documentElement.scrollHeight - window.innerHeight - window.scrollY < 240;
    if (turns.length && near) foot.current?.scrollIntoView({ block: "end" });
  }, [turns]);

  async function send() {
    const instruction = text.trim();
    if (!instruction || following || sending) return;
    setSending(true);
    setProblem("");
    try {
      const response = await fetch("/api/runs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ instruction, conversationId, projectId: conversationId ? undefined : projectId }) });
      const reply = await response.json();
      if (!response.ok) return setProblem(reply.problem);
      if (opens) return router.push(`/workspace/${reply.conversationId}`);
      setText("");
      setConversationId(reply.conversationId);
      setTurns((all) => [...all, { id: reply.id, instruction, status: "running", error: null, rules: [], parts: [] }]);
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
        <section role="status" aria-label="How far CAD is" className="plot flex min-h-64 flex-col items-start justify-between gap-4 p-4 sm:min-h-80 sm:p-6">
          <div className="absolute inset-0 -z-10 sm:hidden"><Street crop="1135 472 840 840" built={live.total ? live.done / live.total : 0} walking /></div>
          <div className="absolute inset-0 -z-10 max-sm:hidden"><Street crop="388 547 1773 747" built={live.total ? live.done / live.total : 0} walking align="xMidYMid" /></div>
          <div className="on sheet max-w-full space-y-0.5 px-4 py-3 sm:max-w-md sm:px-5">
            <p className="text-lg font-semibold tracking-[-0.02em]">{live.total ? `${live.done} of ${live.total} steps done` : "Getting started"}</p>
            <p className="truncate text-soft">{live.now}</p>
          </div>
          <div className="on flex flex-wrap items-center gap-x-4 gap-y-2"><button type="button" className="btn btn-white" onClick={() => void fetch(`/api/runs/${following}/stop`, { method: "POST" })}>Stop</button><span className="sheet rounded-[10px] px-3 py-1.5 text-sm">You can close this page. CAD keeps going.</span></div>
        </section>
      )}
      {turns.map((t) => <TurnView key={t.id} turn={t} />)}
      {!following && <form onSubmit={(e) => { e.preventDefault(); void send(); }} className={`sheet flex items-end gap-2 p-2.5 text-left ring-1 ring-line focus-within:ring-2 focus-within:ring-mat ${opens ? "" : "sticky bottom-[max(16px,env(safe-area-inset-bottom))]"}`}>
        <label htmlFor="instruction" className="sr-only">{opens ? "What do you want to build?" : "Tell CAD what to do"}</label>
        <textarea id="instruction" rows={opens ? 2 : 1} maxLength={8000} value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); void send(); } }}
          placeholder={opens ? "Describe your app in a sentence" : turns.length ? "Ask for a change" : "Tell CAD what to do"} className="field-sizing-content max-h-60 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 text-[17px] leading-snug outline-none" />
        <button className="btn shrink-0" disabled={!text.trim() || sending}>{opens ? (sending ? "Starting" : "Build it") : "Send"}</button>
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
  return { total, done: Math.min(done.size, total), now: last?.type === "tool" ? last.label : "Reading your request" };
}

function PartView({ part: p }: { part: Part }) {
  if (p.type === "text") return <div className="prose max-w-prose wrap-anywhere"><Markdown>{p.text}</Markdown></div>;
  return (
    <div className="flex items-start gap-3 text-sm">
      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${p.state === "failed" ? "bg-bad" : p.state === "ok" ? "bg-mat-text" : "bg-edge"}`} />
      <span className="min-w-0 flex-1 wrap-anywhere">{p.label}{p.state === "running" && <span className="text-soft">, in progress</span>}{p.state === "failed" && <span className="text-bad">. Failed: {p.problem}</span>}
        {p.detail && <details className="mt-1"><summary className="w-fit text-mat-text">Output</summary><pre className="mt-2 max-h-80 overflow-auto rounded-[10px] bg-desk p-3 font-mono text-xs whitespace-pre-wrap">{p.detail}</pre></details>}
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
      {turn.rules.length > 0 && (
        <details className="text-sm text-soft">
          <summary className="w-fit text-mat-text">Working from {turn.rules.length} of your rules</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">{turn.rules.map((r) => <li key={r.id}>{r.statement}</li>)}</ul>
          <Link href="/profile" className="mt-2 inline-block text-mat-text underline">Correct a rule</Link>
        </details>
      )}
      {log.length > 0 && (
        <details className="text-sm">
          <summary className="w-fit text-mat-text">See the {acts} things CAD did</summary>
          <div className="mt-4 space-y-4 border-l border-line pl-4">{log.map((p, i) => <PartView key={i} part={p} />)}</div>
        </details>
      )}
      {shown.map((p, i) => <PartView key={i} part={p} />)}
      {turn.status === "failed" && <p className="text-bad">This run failed. {turn.error}</p>}
      {turn.status === "stopped" && <p className="text-soft">You stopped this run.</p>}
    </article>
  );
}
