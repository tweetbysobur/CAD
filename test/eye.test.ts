import sharp from "sharp";
import { beforeAll, describe, expect, it } from "vitest";
import { judgePage, judgeRules, parsed } from "@/lib/agent/eye";
import { startRun } from "@/lib/agent/run";
import { register, type User } from "@/lib/auth";
import { query } from "@/lib/db";
import { complete, type Reply, type Request } from "@/lib/model/gateway";
import { inspiration, oneInspiration, smaller } from "@/lib/pictures";
import { listRules, stateRule } from "@/lib/rules";
import { transcript } from "@/lib/transcript";
import { z } from "zod";
import { draw } from "../scripts/scene.mjs";

const reply = (text: string): Reply => ({ text, toolCalls: [], provider: "t", model: "t", usage: { input: 1, output: 1 }, cutOff: false });
const picture = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: "#0a6b4e" } }).png().toBuffer();
let ada: User, ben: User;
beforeAll(async () => { [ada, ben] = [await register({ name: "a", email: "a@example.com", password: "a long password", code: "" }), await register({ name: "b", email: "b@example.com", password: "a long password", code: "" })]; });

describe("pictures a person sends", () => {
  it("are made anew as small JPEGs, and other files are refused", async () => {
    const { format, width, height } = await sharp(Buffer.from(await smaller(await picture(2600, 6000)), "base64")).metadata();
    expect([format, width, height]).toEqual(["jpeg", 1280, 2000]);
    await expect(smaller(Buffer.from("<script>alert(1)</script>"))).rejects.toThrow("could not be read");
  });
  it("stay with their run and are seen by nobody else", async () => {
    const jpeg = await smaller(await picture(40, 40));
    const run = await startRun(ada.id, "Like this", { pictures: [jpeg] }, async () => reply("ok"));
    await run.finished;
    const [kept] = await inspiration(ada.id, run.conversationId);
    expect(kept!.jpeg).toBe(jpeg);
    expect((await transcript(ada.id, run.conversationId))[0]!.pictures).toEqual([`/api/inspiration/${kept!.id}`]);
    expect(await inspiration(ben.id, run.conversationId)).toEqual([]);
    expect(await oneInspiration(ben.id, kept!.id)).toBeUndefined();
  });
});

describe("the check of the work", () => {
  it("holds the files against every rule and says what breaks one", async () => {
    await stateRule(ada.id, { category: "design", statement: "No gradient backgrounds", from: "test" });
    await stateRule(ada.id, { category: "code", statement: "Name files in kebab case", from: "test" });
    const rules = await listRules(ada.id), run = await startRun(ada.id, "x", {}, async () => reply("ok"));
    let asked: Request | undefined;
    const c = { userId: ada.id, runId: run.id, signal: new AbortController().signal, model: async (r: Request) => { asked = r; return reply('Here:\n```json\n{"rules":[{"id":"R1","holds":"no","where":"src/A.tsx","fix":"Rename it"},{"id":"R2","holds":"not here"},{"id":"R9","holds":"no"}]}\n```'); } };
    const found = await judgeRules(c, rules, [{ path: "src/A.tsx", content: "export const a = 1" }], { goal: "g", checks: "" });
    expect(found).toEqual([{ rule: rules[0], holds: "no", where: "src/A.tsx", fix: "Rename it" }]);
    expect(asked!.messages[0]!.content).toContain("export const a = 1");
    expect((await query("SELECT job FROM usage_records WHERE run_id = $1 AND job = 'plan'", [run.id])).length).toBe(1);
    await run.finished;
  });
  it("shows the new page first, then what they sent, then their own work", async () => {
    const run = await startRun(ada.id, "x", {}, async () => reply("ok"));
    let asked: any;
    const c = { userId: ada.id, runId: run.id, signal: new AbortController().signal, model: async (r: Request) => { asked = r.messages[0]; return reply('{"score":6,"must_fix":["hero: too plain"]}'); } };
    expect(await judgePage(c, { wide: "W", phone: "P" }, { inspiration: ["I"], theirs: ["A", "B", "C"] }, { goal: "g", rules: [] })).toEqual({ score: 6, must_fix: ["hero: too plain"] });
    expect(asked.images).toEqual(["W", "P", "I", "A", "B"]);
    await run.finished;
  });
  it("cannot pass a page with a plain fault, however kind the score is", async () => {
    const run = await startRun(ada.id, "x", {}, async () => reply("ok"));
    const c = { userId: ada.id, runId: run.id, signal: new AbortController().signal, model: async () => reply('{"can_do_it":false,"has_picture":false,"filled":true,"readable":true,"finished":true,"score":9,"must_fix":[]}') };
    const page = await judgePage(c, { wide: "W" }, { inspiration: [], theirs: [] }, { goal: "g", rules: [] });
    expect(page!.score).toBe(5);
    expect(page!.must_fix.map((m) => m.split(":")[0])).toEqual(["First screen", "First screen"]);
    await run.finished;
  });
  it("gives nothing for an answer that is not in the asked form", () => {
    expect(parsed(z.object({ score: z.number() }), "I like it")).toBeUndefined();
  });
  it("needs a model that sees, and says so when there is none", async () => {
    await expect(complete({ job: "look", messages: [] }, [{ id: "a", baseUrl: "http://localhost", models: { chat: { model: "a", effort: undefined }, plan: { model: "a", effort: undefined }, code: { model: "a", effort: undefined } } }])).rejects.toThrow("look at pictures");
  });
});

describe("the drawing tool", () => {
  const scene = { size: [240, 200], colours: { ink: "#000", paper: "#fff", red: "#c00" }, things: [{ shape: "box", size: [6, 6, 6], colour: "red" }] };
  it("draws every ready thing, also with no colours of its own named", async () => {
    for (const shape of ["shop", "house", "barberchair", "barberpole", "bench", "lamp", "plant", "table", "counter", "stall", "boat", "sign", "bike", "shelf"]) {
      const { data, W, H } = await draw({ size: [240, 200], colours: { ink: "#000", paper: "#fff", red: "#c00" }, camera: { eye: [0, 3, 14], look: [0, 1.5, 0], lens: 40 }, ground: false, things: [{ shape, colour: "red", at: [0, 0, 0], scale: ["plant", "bike", "bench", "table"].includes(shape) ? 3 : 1 }] });
      let red = 0;
      for (let i = 0; i < data.length; i += data.length / (W * H)) if (data[i]! > 150 && data[i + 1]! < 60) red++;
      expect(red, shape).toBeGreaterThan(10);
    }
  });
  it("draws a solid thing where it stands", async () => {
    const { data, W, H } = await draw(scene);
    const at = (Math.round(H * 0.5) * W + W / 2) * 3;
    expect([W, H]).toEqual([240, 200]);
    expect(data[at]!).toBeGreaterThan(data[at + 1]! + 40);
  });
  it("says what is wrong with a scene", async () => {
    await expect(draw({ ...scene, things: [{ shape: "blob", colour: "red" }] })).rejects.toThrow("things[0]");
    await expect(draw({ ...scene, things: [{ shape: "box", colour: "pink" }] })).rejects.toThrow('"pink"');
  });
});
