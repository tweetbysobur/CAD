import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { drawScene } from "@/lib/workspace";

let sent: string[][] = [], answer: object[] = [];
beforeEach(() => {
  sent = [];
  vi.stubEnv("SPRITES_TOKEN", "t");
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    const body = init.body ? String(init.body) : "";
    if (body.includes('"argv"')) sent.push((JSON.parse(body) as { argv: string[] }).argv);
    return new Response(answer.map((e) => JSON.stringify(e)).join("\n"));
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("a drawing in the workspace", () => {
  it("never sends an empty argument, which the workspace refuses", async () => {
    answer = [{ type: "stdout", data: "Drawn 2000 by 1125\n" }];
    await drawScene("u", "p", "art/a.json", "public/a.webp", false);
    await drawScene("u", "p", "art/a.json", "public/a.webp", true);
    expect(sent.flat()).not.toContain("");
    expect(sent.some((a) => a.at(-1) === "--full")).toBe(true);
    expect(sent.at(-1)!.at(-1)).toBe("--draft");
  });
  it("says so when a command was refused, instead of giving an empty answer", async () => {
    answer = [{ type: "error", error: { code: "invalid_argv" } }];
    await expect(drawScene("u", "p", "art/a.json", "public/a.webp", false)).rejects.toThrow("invalid_argv");
  });
});
