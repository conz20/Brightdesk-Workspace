"use strict";

// Brightdesk Workspace holds only Workspace. The hidden screens of the other products and the code behind them are gone,
// but work that an earlier version saved for them is never touched.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const src = path.join(__dirname, "..", "src");
const read = (file) => fs.readFileSync(path.join(src, file), "utf8");
const app = read("app.js");
const part = (name) => {
  const at = app.search(new RegExp(`^(?:async )?function ${name}\\(`, "m"));
  assert.ok(at >= 0, `there is no ${name}`);
  const line = app.slice(at, app.indexOf("\n", at));
  return line.endsWith("}") ? line : app.slice(at, app.indexOf("\n}\n", at) + 2);
};

test("the page has the screen of Workspace and of no other product", () => {
  const page = read("index.html");
  assert.ok(page.includes('id="workspace-app-wrap"'));
  for (const id of ["editor", "sheet-wrap", "slide-wrap", "notes-wrap", "todo-wrap", "lists-wrap", "forms-wrap", "planner-wrap", "database-wrap"])
    assert.ok(!page.includes(`id="${id}"`), `the page still has ${id}`);
  for (const [, file] of page.matchAll(/<script[^>]* src="([^"]+)"/g))
    assert.ok(fs.existsSync(path.join(src, file)), `${file} is missing`);
});

test("work that was saved for another product is kept as it was", () => {
  const saved = {"loop": {"title": "My workspace"}, "pages": {"title": "A letter", "html": "<p>Dear Sam</p>"}, "slides": {"title": "Our year", "slides": [{"title": "Hello", "body": ""}], "current": 0}};
  const written = {};
  const context = vm.createContext({
    console,
    state: { docs: {}, installedApps: [], app: "loop" },
    defaults: { loop: { title: "My workspace" } },
    launchAppId: "loop",
    installableCatalog: [],
    clone: (value) => JSON.parse(JSON.stringify(value)),
    setStatus() {},
    localStorage: { getItem: () => null },
    commonJsonStorage: {
      readJsonValue: (_store, key) => (key === "brightdesk-docs-v3" ? saved : null),
      writeJsonValue: (_store, key, value) => (written[key] = JSON.parse(JSON.stringify(value))),
    },
  });
  vm.runInContext(
    `let firstLanguageChoice; ${part("installedApp")} ${part("loadLocal")} ${part("storeDocuments")} loadLocal(); storeDocuments();`,
    context,
  );
  assert.deepEqual(written["brightdesk-docs-v3"], saved);
});

test("Check spelling reads the words this person wrote", () => {
  const mine = [{"id": "w1", "name": "Trip plans", "pages": [{"id": "p1", "title": "Pakcing list", "blocks": [{"id": "b1", "type": "paragraph", "content": "Warm socks"}]}]}];
  const words = vm.runInNewContext(`${part("wordsInWorkspace")} ${part("currentDocumentText")} currentDocumentText();`, {
    window: { BrightdeskWorkspaceUI: { read: () => JSON.stringify(mine) } },
  });
  for (const wanted of ["Trip plans", "Pakcing list", "Warm socks"])
    assert.ok(words.split("\n").includes(wanted), `${wanted} is not checked`);
});
