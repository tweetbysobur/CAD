import { execFile } from "node:child_process";

/**
 * A Sprite sleeps 30 seconds after the last visitor leaves, even with work going on.
 * This holds it awake while there is work, and lets it sleep after.
 */
const on = process.env.CAD_ON_SPRITE === "1";
const shared = globalThis as unknown as { cadAwake?: { jobs: number; timer?: NodeJS.Timeout } };
const state = (shared.cadAwake ??= { jobs: 0 });
const tell = (...args: string[]) => execFile("sprite-env", ["keep-awake", ...args], { timeout: 10_000 }, (error) => { if (error) console.error("keep-awake failed", error.message); });

export async function whileAwake<T>(work: Promise<T>): Promise<T> {
  if (!on) return work;
  if (state.jobs++ === 0) {
    tell("--for", "10m");
    // Short holds, renewed. If CAD crashes, the Sprite still gets to sleep.
    state.timer = setInterval(() => tell("--for", "10m"), 5 * 60_000);
  }
  try {
    return await work;
  } finally {
    if (--state.jobs === 0) {
      clearInterval(state.timer);
      tell("--release");
    }
  }
}
