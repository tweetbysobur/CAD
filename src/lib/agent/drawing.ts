import sharp from "sharp";
import { canSee } from "../model/gateway";
import { drawScene, readWorkspaceFile, writeFile } from "../workspace";
import { judgeDrawing, type Asker, type DrawingOpinion } from "./eye";

/**
 * Drawing has an end. The judge can always find one more thing, and one build drew the same street
 * thirteen times and never got to the app. So each picture gets a few tries, and the best one stays.
 */
export const TRIES = 4, GOOD = 7, ALL_TRIES = 12, MORE = 2;
type Picture = { tries: number; allowed: number; notes: string[]; best?: { score: number; scene: string } };
export type Drawings = Map<string, Picture>;
type Where = Asker & { projectId: string; drawings: Drawings };

const total = (d: Drawings) => [...d.values()].reduce((n, p) => n + p.tries, 0);
/** Told to the judge, who has called a tall picture wide and sent the drawer in circles. */
async function format(jpeg: string): Promise<string> {
  try {
    const { width = 0, height = 0 } = await sharp(Buffer.from(jpeg, "base64")).metadata();
    return width > height ? "wide, for a computer" : width < height ? "tall, for a phone" : "square";
  } catch { return ""; }
}
/** A check that found the page weak opens the pictures again, a little. */
export const drawAgain = (d: Drawings | undefined) => d?.forEach((p) => { p.allowed = p.tries + MORE; });

export async function drawPicture(c: Where, i: { scene: string; save_as: string; shows: string; draft: boolean }) {
  const p = c.drawings.get(i.save_as) ?? { tries: 0, allowed: TRIES, notes: [] };
  c.drawings.set(i.save_as, p);
  if (p.tries >= p.allowed || total(c.drawings) >= ALL_TRIES) return { settled: true, seen: `This picture is settled${p.best ? ` at ${p.best.score} of 10` : ""}. Go on with the next step and do not draw it again.` };
  const paint = (draft: boolean) => drawScene(c.userId, c.projectId, i.scene, i.save_as, draft, c.signal);
  const scene = await readWorkspaceFile(c.userId, c.projectId, i.scene, c.signal);
  // A scene with a mistake in it draws nothing, so it does not cost a try.
  const drawn = await paint(i.draft);
  if (!drawn.jpeg) return { failed: drawn.output };
  const last = ++p.tries >= p.allowed || total(c.drawings) >= ALL_TRIES;
  const found: DrawingOpinion | undefined = canSee() || c.model ? await judgeDrawing(c, drawn.jpeg, i.shows, p.notes, await format(drawn.jpeg)).catch((error) => { if (c.signal.aborted) throw error; console.error("a drawing could not be looked at", error); return undefined; }) : undefined;
  const good = (found?.score ?? 0) >= GOOD, best = p.best;
  if (found && scene && (!best || found.score >= best.score)) p.best = { score: found.score, scene };
  p.notes.push(...(found?.change ?? []));
  let full = !i.draft, kept = "";
  if (last && best && found && best.score > found.score) {
    await writeFile(c.userId, c.projectId, i.scene, best.scene, c.signal);
    full = Boolean((await paint(false)).jpeg);
    kept = ` An earlier try was better, at ${best.score} of 10, so that one is back in ${i.scene} and in ${i.save_as}.`;
  } else if ((good || last) && i.draft) full = Boolean((await paint(false)).jpeg);
  if (good) p.allowed = p.tries;
  const settled = good || last;
  const score = found ? `${found.score} of 10. A stranger sees: ${found.sees}` : "It could not be looked at this time.";
  return { drawn: i.save_as, settled, ...(settled && !full ? { note: "Only a small draft was saved." } : {}),
    seen: settled ? `${score}${kept} This picture is settled. Go on with the next step.` : `${score}\nChange now:\n${(found?.change ?? []).map((x) => `- ${x}`).join("\n")}\n${p.allowed - p.tries} ${p.allowed - p.tries === 1 ? "try" : "tries"} left. Change all of these at once.` };
}
