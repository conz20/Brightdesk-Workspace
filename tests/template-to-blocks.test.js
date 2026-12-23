"use strict";

// A Word template becomes Workspace page parts of plain text, and whatever cannot come across is named.
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  blocksFromWordHtml,
  previewHtml,
} = require("../src/template-to-blocks");
const templates = require("../src/workspace-templates");
const service = require("../src/workspace-service");

const WORD =
  "<h1>Quarterly Business Review</h1><p><strong>Prepared for the leadership team</strong></p>" +
  "<h2>Highlights</h2><p>Replace this text &amp; more.</p>" +
  "<ul><li>First<ul><li>Inner</li></ul></li><li>Second</li></ul><ol><li>Step one</li></ol>" +
  "<table><tr><td><p>Measure</p></td><td><p>Target</p></td></tr><tr><td><p>Revenue</p></td></tr></table>" +
  '<p><img src="data:image/png;base64,AAAA" /></p><p><script>alert(1)</script>Safe</p>';

test("headings, paragraphs, lists and tables come across in order, as plain text", () => {
  const { blocks } = blocksFromWordHtml(WORD);
  assert.deepEqual(
    blocks.map((block) => block.type),
    [
      "heading",
      "paragraph",
      "heading",
      "paragraph",
      "bullet",
      "bullet",
      "bullet",
      "numbered",
      "table",
      "paragraph",
    ],
  );
  assert.equal(blocks[0].content, "Quarterly Business Review");
  assert.equal(blocks[3].content, "Replace this text & more.");
  assert.deepEqual(
    blocks.slice(4, 7).map((block) => block.content),
    ["First", "Inner", "Second"],
  );
  assert.deepEqual(
    blocks[8].rows,
    [
      ["Measure", "Target"],
      ["Revenue", ""],
    ],
    "short rows are filled so the table is square",
  );
  assert.equal(
    blocks[9].content,
    "alert(1)Safe",
    "tags never survive, so nothing from the file can run",
  );
});

test("styling and pictures that cannot come across are named, not dropped silently", () => {
  const { warnings } = blocksFromWordHtml(WORD);
  assert.ok(warnings.some((line) => /plain text/.test(line)));
  assert.ok(warnings.some((line) => /Pictures/.test(line)));
  assert.ok(
    blocksFromWordHtml("<p> </p>").warnings.some((line) =>
      /No words/.test(line),
    ),
  );
});

test("very large tables are cut to what a Workspace table can hold, and say so", () => {
  const row = `<tr>${"<td>x</td>".repeat(60)}</tr>`;
  const { blocks, warnings } = blocksFromWordHtml(
    `<table>${row.repeat(3)}</table>`,
  );
  assert.equal(blocks[0].rows[0].length, 50);
  assert.ok(
    warnings.some((line) => /larger than 500 rows or 50 columns/.test(line)),
  );
});

test("the preview shows the page as Workspace will make it, with every word escaped", () => {
  const html = previewHtml([
    { type: "heading", content: "<b>Plan</b>" },
    { type: "table", rows: [["a & b"]] },
  ]);
  assert.match(html, /<h2>&lt;b&gt;Plan&lt;\/b&gt;<\/h2>/);
  assert.match(html, /a &amp; b/);
});

test("an imported template becomes a new page in the open workspace, named after it", () => {
  let workspace = service.createWorkspace({ name: "Mine" });
  workspace = service.addPage(workspace, {
    title: "Quarterly Business Review",
  });
  const made = {
    title: "Quarterly Business Review",
    ...blocksFromWordHtml(WORD),
  };
  const added = templates.addImported(service, workspace, made);
  const page = added.workspace.pages.find((item) => item.id === added.pageId);
  assert.equal(
    page.title,
    "Quarterly Business Review 2",
    "a page with the same name gets a number behind it",
  );
  assert.equal(page.blocks.length, made.blocks.length);
  assert.equal(
    page.blocks.find((block) => block.type === "table").rows[1][0],
    "Revenue",
  );
  assert.throws(
    () => templates.addImported(service, workspace, null),
    /could not be opened/,
  );
});
