import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const hooks = JSON.parse(await readFile(new URL("../.codex/hooks.json", import.meta.url), "utf8"));

test("PostToolUse matcher includes the apply_patch tool", () => {
  const postToolUse = hooks.hooks.PostToolUse.find((entry) =>
    new RegExp(entry.matcher).test("apply_patch"),
  );

  assert.ok(postToolUse, "PostToolUse must match apply_patch events");
});
