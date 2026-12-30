import { beforeAll, expect, it } from "vitest";
import { register, type User } from "@/lib/auth";
import { saveFile } from "@/lib/building";
import { createProject } from "@/lib/projects";
import { share, sharedFile, sharedPicture, sharedProject, unshare } from "@/lib/sharing";

let ada: User, ben: User, id: string;
beforeAll(async () => {
  [ada, ben] = [await register({ name: "a", email: "a@example.com", password: "a long password", code: "" }), await register({ name: "b", email: "b@example.com", password: "a long password", code: "" })];
  ({ id } = await createProject(ada.id, "Tasks", "a task app"));
});
const evidence = (repo: string) => [{ label: `Written in ${repo}, AGENTS.md, line 3`, url: `https://github.com/ada/${repo}/blob/abc/AGENTS.md#L3` }];

it("shares only what was built, by its owner, and stops for good", async () => {
  expect(await share(ada.id, id, async () => true)).toBeUndefined();
  await saveFile(ada.id, id, "a.ts", "code", [{ statement: "Open rule", evidence: evidence("open") }, { statement: "Closed rule", evidence: evidence("secret-client") }, { statement: "Broken rule", evidence: evidence("unknown") }]);
  expect(await share(ben.id, id, async () => true)).toBeUndefined();
  const key = (await share(ada.id, id, async (r) => { if (r === "ada/unknown") throw new Error("GitHub is down"); return r === "ada/open"; }))!;
  const page = (await sharedProject(key))!;
  expect(page.choices[0]).toMatchObject({ statement: "Open rule", evidence: evidence("open"), files: ["a.ts"] });
  const everything = JSON.stringify([page, await sharedFile(key, "a.ts")]);
  expect(everything).not.toMatch(/secret-client|unknown/);
  expect(everything).toContain("From a private project");
  expect(everything).not.toContain(ada.id);
  // A repository that appears later was never checked, so it is not named.
  await saveFile(ada.id, id, "b.ts", "code", [{ statement: "Later", evidence: evidence("later") }]);
  expect(JSON.stringify(await sharedProject(key))).not.toContain("ada/later");
  await unshare(ben.id, id);
  expect(await sharedProject(key)).toBeDefined();
  await unshare(ada.id, id);
  for (const gone of [await sharedProject(key), await sharedFile(key, "a.ts"), await sharedPicture(key, "phone"), await sharedProject("' OR 1=1 --")]) expect(gone).toBeUndefined();
  expect(await share(ada.id, id, async () => true)).not.toBe(key);
});
