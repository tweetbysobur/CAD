/** Runs once when the server starts. Work that a restart cut short goes on, with nobody watching. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { resumeRuns } = await import("./lib/agent/run");
  resumeRuns().catch((error) => console.error("could not pick up unfinished work", error));
}
