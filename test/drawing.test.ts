import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Reply, Request } from "@/lib/model/gateway";

const disk = new Map<string, string>(), painted: { draft: boolean; scene: string }[] = [];
vi.mock("@/lib/db", async (real) => ({ ...(await real<object>()), query: async () => [] }));
vi.mock("@/lib/workspace", async (real) => ({
  ...(await real<object>()),
  readWorkspaceFile: async (_u: string, _p: string, file: string) => disk.get(file),
  writeFile: async (_u: string, _p: string, file: string, text: string) => { disk.set(file, text); },
  drawScene: async (_u: string, _p: string, scene: string, _t: string, draft: boolean) => {
    painted.push({ draft, scene: disk.get(scene)! });
    return disk.get(scene) === "broken" ? { output: "things[0] is wrong" } : { jpeg: "J", output: "Drawn." };
  },
}));
const { drawAgain, drawPicture } = await import("@/lib/agent/drawing");

let asked: string[] = [];
const artist = (...scores: number[]) => {
  const model = async (r: Request): Promise<Reply> => { asked.push(r.messages[0]!.content!); return { text: JSON.stringify({ score: scores.shift(), sees: "a street", change: ["a", "b", "c", "d"].map((x) => `${x}${asked.length}`) }), toolCalls: [], provider: "t", model: "t", usage: { input: 1, output: 1 }, cutOff: false }; };
  const c = { userId: "u", runId: "r", projectId: "p", signal: new AbortController().signal, model, drawings: new Map() };
  return { c, draw: (scene: string, save_as = "public/street.webp") => { disk.set("art/street.json", scene); return drawPicture(c, { scene: "art/street.json", save_as, shows: "a barber street", draft: true }) as Promise<any>; } };
};
beforeEach(() => { disk.clear(); painted.length = 0; asked = []; });

describe("drawing", () => {
  it("ends at once when a picture is good, and saves it in full size", async () => {
    const { draw } = artist(7);
    expect((await draw("one")).settled).toBe(true);
    expect(painted.map((p) => p.draft)).toEqual([true, false]);
    expect((await draw("two")).seen).toContain("do not draw it again");
    expect(painted).toHaveLength(2);
  });
  it("gives four tries, then puts the best one back", async () => {
    const { draw } = artist(4, 6, 5, 3);
    for (const s of ["one", "two", "three"]) expect((await draw(s)).settled).toBe(false);
    const end = await draw("four");
    expect(end).toMatchObject({ settled: true });
    expect(end.seen).toContain("at 6 of 10");
    expect(disk.get("art/street.json")).toBe("two");
    expect(painted.at(-1)).toEqual({ draft: false, scene: "two" });
  });
  it("asks for three changes at most, and tells the judge what it asked before", async () => {
    const { draw } = artist(4, 5);
    expect((await draw("one")).seen).not.toContain("d1");
    await draw("two");
    expect(asked[1]).toContain("- a1");
  });
  it("does not count a scene that cannot be drawn", async () => {
    const { c, draw } = artist(5);
    expect(await draw("broken")).toEqual({ failed: "things[0] is wrong" });
    expect(c.drawings.get("public/street.webp").tries).toBe(0);
  });
  it("opens a little after a weak check, and never goes past the total, whatever the file is called", async () => {
    const { c, draw } = artist(...Array(20).fill(3));
    for (let i = 0; i < 4; i++) await draw(`s${i}`);
    drawAgain(c.drawings);
    expect((await draw("s5")).settled).toBe(false);
    expect((await draw("s6")).settled).toBe(true);
    for (let i = 0; i < 20; i++) await draw(`n${i}`, `public/n${i}.webp`);
    expect(asked).toHaveLength(12);
  });
});
