import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { startRun } from "@/lib/agent/run";
import { register, type User } from "@/lib/auth";
import { query } from "@/lib/db";
import { allow, buildsLeft } from "@/lib/limits";
import type { Reply } from "@/lib/model/gateway";
import { createProject, listProjects } from "@/lib/projects";

let owner: User, ada: User, ben: User;
const person = (name: string) => register({ name, email: `${name}@example.com`, password: "a long password", code: "" });
const model = async (): Promise<Reply> => ({ text: "Hello.", toolCalls: [], provider: "t", model: "t", usage: { input: 1, output: 1 }, cutOff: false });
beforeAll(async () => { owner = await person("owner"); ada = await person("ada"); ben = await person("ben"); });
afterEach(() => vi.unstubAllEnvs());

describe("daily limits", () => {
  it("gives each person two new projects a day, and the owner no limit", async () => {
    // Asked for at once, so a race cannot slip a third one through.
    const tries = await Promise.allSettled([1, 2, 3, 4].map((n) => createProject(ada.id, `p${n}`, "goal")));
    expect(tries.filter((t) => t.status === "fulfilled")).toHaveLength(2);
    expect(await listProjects(ada.id)).toHaveLength(2);
    expect(await buildsLeft(ada.id)).toBe(0);
    expect(await buildsLeft(ben.id)).toBe(2);
    for (let n = 0; n < 4; n++) await createProject(owner.id, `o${n}`, "goal");
    expect(await buildsLeft(owner.id)).toBeUndefined();
  });
  it("stops everyone at the daily total, without counting the owner", async () => {
    vi.stubEnv("CAD_BUILDS_PER_DAY", "3");
    await createProject(ben.id, "b1", "goal");
    await expect(createProject(ben.id, "b2", "goal")).rejects.toThrow("for everyone");
    await createProject(owner.id, "o5", "goal");
  });
  it("opens again after 24 hours", async () => {
    await query("UPDATE projects SET created_at = now() - interval '25 hours' WHERE user_id = $1", [ada.id]);
    expect(await buildsLeft(ada.id)).toBe(2);
  });
  it("limits messages and learning too", async () => {
    vi.stubEnv("CAD_MESSAGES_PER_PERSON", "1");
    await (await startRun(ben.id, "Hi", {}, model)).finished;
    await expect(startRun(ben.id, "Hi again", {}, model)).rejects.toThrow("used your 1 messages");
    vi.stubEnv("CAD_LEARNINGS_PER_PERSON", "0");
    await expect(allow("learnings", ben.id)).rejects.toThrow("learning rounds");
  });
  it("slows down a flood of new accounts", async () => {
    vi.stubEnv("CAD_ACCOUNTS_PER_HOUR", "3");
    await expect(person("dan")).rejects.toThrow("Many people are joining");
  });
});
