import { readFileSync } from "node:fs";
import { z } from "zod";

/** The kind of work a call is for. Each provider says which of its models does each job. */
export type Job = "chat" | "plan" | "code" | "look";

/** A model name, how long a thinking model may think, and how much chance goes into its words, for models that take those settings. */
const choice = z.union([z.string(), z.object({ model: z.string(), effort: z.string().optional(), temperature: z.number().min(0).max(2).optional() })]).transform((c): { model: string; effort?: string | undefined; temperature?: number | undefined } => (typeof c === "string" ? { model: c } : c));

const providers = z.array(z.object({
  id: z.string().min(1),
  baseUrl: z.url(),
  /** Name of the variable that holds the key. Leave it out behind a Sprites connector, which adds the key itself. */
  apiKeyEnv: z.string().optional(),
  models: z.object({ chat: choice, plan: choice, code: choice, /** A model that takes pictures. Without one, CAD builds without seeing its work. */ look: choice.optional() }),
})).min(1);
export type Provider = z.infer<typeof providers>[number];

export function loadProviders(): Provider[] {
  const file = process.env.CAD_PROVIDERS_FILE;
  const text = file ? readFileSync(file, "utf8") : process.env.CAD_PROVIDERS;
  return text ? providers.parse(JSON.parse(text)) : [];
}

/** Whether any provider can look at pictures. */
export const canSee = () => loadProviders().some((p) => p.models.look);

export type ToolCall = { id: string; name: string; arguments: string };
export type ChatMessage =
  | { role: "system" | "user"; content: string; /** JPEG, as base64. */ images?: string[] }
  | { role: "assistant"; content: string; toolCalls?: ToolCall[] }
  | { role: "tool"; content: string; toolCallId: string };
export type ToolSpec = { name: string; description: string; parameters: unknown };
export type Reply = {
  text: string; toolCalls: ToolCall[]; provider: string; model: string;
  usage: { input: number; output: number }; cutOff: boolean;
};
export type Request = { job: Job; messages: ChatMessage[]; tools?: ToolSpec[]; signal?: AbortSignal; onText?: (text: string) => void };

export class ModelError extends Error {
  constructor(message: string, readonly retry: boolean) { super(message); }
}

const ATTEMPTS = 3;
const SILENCE_MS = 90_000;

/** Tries each provider in order. It moves on only while nothing has been shown to the person yet. */
export async function complete(request: Request, list = loadProviders(), wait = (ms: number) => new Promise((r) => setTimeout(r, ms))): Promise<Reply> {
  if (!list.length) throw new ModelError("No model is set up yet. Add one with CAD_PROVIDERS.", false);
  list = list.filter((p) => p.models[request.job]);
  if (!list.length) throw new ModelError("No model that can look at pictures is set up.", false);
  let problem: unknown;
  for (const provider of list) {
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
      let shown = false;
      try {
        return await call(provider, { ...request, onText: (text) => { shown = true; request.onText?.(text); } });
      } catch (error) {
        if (request.signal?.aborted || shown) throw error;
        problem = error;
        if (error instanceof ModelError && !error.retry) break;
        if (attempt < ATTEMPTS) await wait(500 * 2 ** attempt);
      }
    }
  }
  throw problem;
}

const wire = (m: ChatMessage) => {
  if (m.role === "tool") return { role: "tool", tool_call_id: m.toolCallId, content: m.content };
  if (m.role === "assistant" && m.toolCalls?.length) {
    return { role: "assistant", content: m.content, tool_calls: m.toolCalls.map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: c.arguments } })) };
  }
  if (m.role === "user" && m.images?.length) return { role: "user", content: [...m.images.map((i) => ({ type: "image_url", image_url: { url: `data:image/jpeg;base64,${i}` } })), { type: "text", text: m.content }] };
  return { role: m.role, content: m.content };
};

type Chunk = {
  choices?: { finish_reason?: string | null; delta?: { content?: string | null; tool_calls?: { index: number; id?: string; function?: { name?: string; arguments?: string } }[] } }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number } | null;
  error?: { message?: string };
};

async function call(provider: Provider, request: Request): Promise<Reply> {
  const { model, effort, temperature } = provider.models[request.job]!;
  const key = provider.apiKeyEnv ? process.env[provider.apiKeyEnv] : undefined;
  if (provider.apiKeyEnv && !key) throw new ModelError(`${provider.id} has no key. Set ${provider.apiKeyEnv}.`, false);

  // Ends the call when the provider goes silent, not when a long answer takes its time.
  const silence = new AbortController();
  let timer = setTimeout(() => silence.abort(), SILENCE_MS);
  const signal = request.signal ? AbortSignal.any([request.signal, silence.signal]) : silence.signal;

  try {
    const response = await fetch(`${provider.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      signal,
      headers: { "content-type": "application/json", ...(key ? { authorization: `Bearer ${key}` } : {}) },
      body: JSON.stringify({
        model, ...(effort ? { reasoning_effort: effort } : {}), ...(temperature === undefined ? {} : { temperature }), stream: true, stream_options: { include_usage: true }, messages: request.messages.map(wire),
        ...(request.tools?.length ? { tools: request.tools.map((t) => ({ type: "function", function: t })) } : {}),
      }),
    });
    if (!response.ok || !response.body) {
      // The body can repeat the request, so it goes to the server log and not to the screen.
      console.error("model call failed", provider.id, model, response.status, (await response.text()).slice(0, 500));
      throw new ModelError(`${provider.id} answered with error ${response.status}.`, response.status === 429 || response.status >= 500);
    }

    const calls: ToolCall[] = [];
    let text = "", buffer = "", finish: string | null = null;
    const usage = { input: 0, output: 0 };
    const read = (line: string) => {
      if (!line.startsWith("data:")) return;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") return;
      const chunk = JSON.parse(data) as Chunk;
      if (chunk.error) throw new ModelError(`${provider.id} stopped with an error.`, true);
      if (chunk.usage) { usage.input = chunk.usage.prompt_tokens ?? 0; usage.output = chunk.usage.completion_tokens ?? 0; }
      const choice = chunk.choices?.[0];
      if (choice?.finish_reason) finish = choice.finish_reason;
      if (choice?.delta?.content) { text += choice.delta.content; request.onText?.(choice.delta.content); }
      for (const part of choice?.delta?.tool_calls ?? []) {
        const entry = (calls[part.index] ??= { id: "", name: "", arguments: "" });
        if (part.id) entry.id = part.id;
        if (part.function?.name) entry.name = part.function.name;
        entry.arguments += part.function?.arguments ?? "";
      }
    };
    const decoder = new TextDecoder();
    for await (const bytes of response.body) {
      clearTimeout(timer);
      timer = setTimeout(() => silence.abort(), SILENCE_MS);
      buffer += decoder.decode(bytes, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      lines.forEach(read);
    }
    read(buffer);
    if (!finish) throw new ModelError(`${provider.id} closed the connection early.`, true);
    return { text, toolCalls: calls.filter(Boolean), provider: provider.id, model, usage, cutOff: finish === "length" };
  } catch (error) {
    if (silence.signal.aborted) throw new ModelError(`${provider.id} stopped answering.`, true);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
