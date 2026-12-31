"use strict";
// The right-click menu of a page at the side: open, new page inside, rename, move and delete.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const win = fs.readFileSync(
  path.join(root, "src", "workspace-window.js"),
  "utf8",
);
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
const start = win.indexOf("function openPageMenu");
const menu = win.slice(start, win.indexOf("function arrangePages", start));

test("every page row at the side opens the menu on a right-click, where the mouse is", () => {
  assert.match(
    win,
    /row\.addEventListener\('contextmenu', event => openPageMenu\(event, pageId\)\)/,
  );
  assert.match(menu, /event\.preventDefault\(\)/);
  assert.match(menu, /left: event\.clientX, bottom: event\.clientY/);
});

test("Open and New page inside work on the right-clicked page", () => {
  assert.match(
    menu,
    /caption: 'Open', pick: \(\) => ui\(\)\.openPage\(pageId\)/,
  );
  assert.match(
    menu,
    /caption: 'New page inside', pick: \(\) => ui\(\)\.newPage\(pageId\)/,
  );
});

test("Rename and Delete open the page first, then use the buttons that work on the open page", () => {
  assert.match(menu, /ui\(\)\.openPage\(pageId\);\s*\$\(button\)\.click\(\);/);
  assert.match(
    menu,
    /caption: 'Rename this page…', pick: thenOpen\('workspace-rename-page'\)/,
  );
  assert.match(
    menu,
    /caption: 'Delete this page', pick: thenOpen\('workspace-delete-page'\)/,
  );
});

test("Move this page into offers only places the page can go, by their own names", () => {
  assert.match(
    menu,
    /page\.parentId \? \[\{ caption: 'No other page', pick: \(\) => movePage\(pageId, ''\) \}\]/,
  );
  assert.match(
    menu,
    /row\.page\.id !== pageId && row\.page\.id !== page\.parentId && !links\.isInside\(pages, row\.page\.id, pageId\)/,
  );
  assert.match(
    menu,
    /own: true, pick: \(\) => movePage\(pageId, row\.page\.id\)/,
  );
});

test("every word of the menu is in every window-words file", () => {
  const dir = path.join(root, "src", "window-words");
  const files = fs.readdirSync(dir).filter((name) => name.endsWith(".json"));
  assert.ok(files.length >= 51, `${files.length} window-words files`);
  const phrases = [
    "Open",
    "New page inside",
    "Rename this page…",
    "Move this page into",
    "Delete this page",
    "No other page",
  ];
  for (const name of files) {
    const words = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
    for (const phrase of phrases)
      assert.ok(
        typeof words[phrase] === "string" && words[phrase].trim(),
        `${name}: ${phrase}`,
      );
  }
});

test("the README describes the menu", () => {
  assert.match(readme, /\*\*Right-click a page at the side\*\*/);
});
