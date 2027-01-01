import { parseSync } from "oxc-parser";
import { expect, test } from "vitest";
import { BROWSER_CHECK } from "../src/lib/browser-check";

// The check goes to the workspace as text, so neither the type check nor the build reads it.
test("the browser check is valid JavaScript", () => {
  expect(parseSync("check.mjs", BROWSER_CHECK, { showSemanticErrors: true }).errors.map((e) => e.message)).toEqual([]);
});
