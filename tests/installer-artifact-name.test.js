"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const workflow = fs.readFileSync(
  path.join(__dirname, "..", ".github", "workflows", "product-installers.yml"),
  "utf8",
);

test("installer downloads are named Brightdesk-Workspace, not the internal loop key", () => {
  const names = [
    ...workflow.matchAll(/^\s*(?:name|pattern):\s*(Brightdesk-[^\s]+)/gm),
  ].map((m) => m[1]);
  assert.ok(
    names.length >= 2,
    "expected the upload name and the download pattern",
  );
  for (const name of names) {
    assert.match(
      name,
      /^Brightdesk-Workspace-/,
      `download name "${name}" must use the product name`,
    );
  }
});
