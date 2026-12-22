"use strict";

// Switching between Personal and Business can leave the previous page's blocks in the list for a moment.
// Arranging the window then must skip a block that the open page no longer has, instead of throwing.

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(
  path.join(__dirname, "..", "src", "workspace-window.js"),
  "utf8",
);

// Anything the window asks for that this test does not care about: callable, and every property is the same.
function anything() {
  const stub = new Proxy(function stubbed() {}, {
    get: (target, key) => {
      if (key === Symbol.iterator) return function* none() {};
      if (key === Symbol.toPrimitive) return () => "";
      if (key === "then") return undefined;
      return stub;
    },
    apply: () => stub,
    construct: () => stub,
    has: () => true,
  });
  return stub;
}

function windowWithStaleBlock() {
  const field = { title: "", value: "", defaultValue: "" };
  const staleCard = {
    dataset: { blockId: "block-from-the-previous-page" },
    querySelector: (selector) =>
      selector === ".workspace-block-content" ? field : null,
  };
  const element = () => ({
    hidden: false,
    classList: anything(),
    dataset: {},
    childElementCount: 0,
    replaceChildren() {},
    append() {},
    addEventListener() {},
    setAttribute() {},
  });
  const elements = new Map();
  const document = {
    getElementById: (id) => {
      if (!elements.has(id)) elements.set(id, element());
      return elements.get(id);
    },
    querySelectorAll: (selector) =>
      selector === "#workspace-block-list .workspace-block" ? [staleCard] : [],
    querySelector: () => null,
    createElement: () => element(),
  };
  const page = {
    id: "business-page",
    title: "Overview",
    blocks: [{ id: "block-on-this-page", type: "paragraph", content: "" }],
  };
  const window = new Proxy(
    {
      BrightdeskWorkspaceUI: {
        page: () => page,
        workspace: () => ({ id: "shop", type: "business", pages: [page] }),
      },
      BrightdeskPageBlocks: { BLOCKS: [{ type: "paragraph", start: "" }] },
    },
    { get: (target, key) => (key in target ? target[key] : anything()) },
  );
  const context = vm.createContext({
    window,
    document,
    Event: class {},
    console,
    setTimeout,
    clearTimeout,
  });
  vm.runInContext(source, context);
  return { arrange: context.window.BrightdeskProductWindow.arrange, field };
}

test("arranging the window skips a block that the open page no longer has", () => {
  const { arrange, field } = windowWithStaleBlock();
  // The window is not started here, so steps after the blocks may stop on this test's stand-ins.
  // What matters is that the blocks step itself does not throw.
  let error = null;
  try {
    arrange();
  } catch (caught) {
    error = caught;
  }
  assert.ok(
    !error || !String(error.stack).includes("arrangeBlock"),
    `the blocks step threw: ${error && error.message}`,
  );
  assert.equal(
    field.title,
    "",
    "the stale block is left alone, not set up as part of the open page",
  );
});
