"use strict";

// The window side of imported templates in Workspace: a Word template becomes a new page of plain-text parts.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (file) =>
  fs.readFileSync(path.join(__dirname, "..", "src", file), "utf8");

test("an imported template is drawn in a frame that runs nothing and fetches nothing", () => {
  const gallery = read("frame/template-gallery.js");
  assert.match(gallery, /frame\.setAttribute\(['"]sandbox['"], ['"]['"]\)/);
  assert.match(
    gallery,
    /default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:/,
  );
  assert.doesNotMatch(gallery, /allow-scripts|allow-same-origin/);
});

test("the File page passes the imported templates to the gallery and closes before opening one", () => {
  assert.match(
    read("frame/file-area.js"),
    /own: product\.templates\.own && \{ \.\.\.product\.templates\.own, open: id => then\(\(\) => product\.templates\.own\.open\(id\)\)\(\) \}/,
  );
});

test("a Word template is turned into page parts by the main process and added as a new page", () => {
  const win = read("workspace-window.js");
  assert.match(
    win,
    /window\.BrightdeskWorkspaceTemplates\.addImported\(service, workspace, made\)/,
  );
  assert.match(win, /if \(isAdded\) ui\(\)\.openPage\(pageId\)/);
  const main = read("main.js");
  assert.match(main, /families: \[['"]word['"]\]/);
  assert.match(main, /kind: ['"]workspace-page['"]/);
  assert.match(main, /blocksFromWordHtml\(opened\.html\)/);
  assert.match(
    main,
    /previewHtml\(made\.blocks\)/,
    "the preview shows the page Workspace will make",
  );
});

test("the window reaches imported templates only by id, never by a file path", () => {
  const preload = read("preload.js");
  const start = preload.indexOf("templates: Object.freeze({");
  assert.ok(start > 0);
  const bridge = preload.slice(start, preload.indexOf("}),", start));
  assert.doesNotMatch(bridge, /path|file/i);
});
