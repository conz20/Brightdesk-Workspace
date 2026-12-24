"use strict";

// Turns the HTML that the Word reader makes into Workspace page parts: headings, paragraphs, lists and tables.
// Workspace parts hold plain text, so nothing from the file can run, and anything that cannot come across is named.

const ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};
const MAX_BLOCKS = 2000;
const MAX_TEXT = 10000;
const MAX_ROWS = 500;
const MAX_COLUMNS = 50;

const decode = (text) =>
  text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (whole, name) => {
    if (name[0] === "#") {
      const code =
        name[1] === "x" || name[1] === "X"
          ? parseInt(name.slice(2), 16)
          : parseInt(name.slice(1), 10);
      return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : "";
    }
    return ENTITIES[name.toLowerCase()] ?? whole;
  });

const plain = (html) =>
  decode(
    String(html)
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<[^>]*>/g, ""),
  )
    .replace(/\s+/g, " ")
    .trim();

// Finds each element of the given names at this level, with its matching end tag, so nested lists and tables stay whole.
function elements(html, names) {
  const found = [];
  const open = new RegExp(`<(${names.join("|")})\\b[^>]*>`, "gi");
  let start;
  while ((start = open.exec(html))) {
    const name = start[1].toLowerCase();
    const tag = new RegExp(`<(/?)${name}\\b[^>]*>`, "gi");
    tag.lastIndex = start.index + start[0].length;
    let depth = 1;
    let mark;
    while (depth && (mark = tag.exec(html))) depth += mark[1] ? -1 : 1;
    const end = mark ? mark.index : html.length;
    found.push({
      name,
      start: start.index,
      inner: html.slice(start.index + start[0].length, end),
    });
    open.lastIndex = mark ? mark.index + mark[0].length : html.length;
  }
  return found;
}

function listItems(html, type, blocks) {
  for (const item of elements(html, ["li"])) {
    const nested = elements(item.inner, ["ul", "ol"]);
    const own = nested.length
      ? item.inner.slice(0, nested[0].start)
      : item.inner;
    const text = plain(own);
    if (text) blocks.push({ type, content: text.slice(0, MAX_TEXT) });
    for (const list of nested)
      listItems(list.inner, list.name === "ol" ? "numbered" : "bullet", blocks);
  }
}

function tableRows(html, notes) {
  const rows = [];
  for (const row of elements(html, ["tr"])) {
    const cells = elements(row.inner, ["td", "th"]).map((cell) =>
      plain(cell.inner).slice(0, MAX_TEXT),
    );
    if (cells.length) rows.push(cells);
  }
  if (rows.length > MAX_ROWS || rows.some((row) => row.length > MAX_COLUMNS))
    notes.add("large-table");
  const kept = rows.slice(0, MAX_ROWS).map((row) => row.slice(0, MAX_COLUMNS));
  const width = Math.max(0, ...kept.map((row) => row.length));
  return kept.map((row) => [...row, ...Array(width - row.length).fill("")]);
}

const NOTE_WORDS = {
  styling:
    "Bold, italic, colours and fonts become plain text, because Workspace pages keep plain text.",
  pictures:
    "Pictures in the file are not brought in. You can add them to the page yourself.",
  "large-table":
    "A table was larger than 500 rows or 50 columns, so only that much of it was kept.",
  "too-long": "The file was very long, so only its first 2000 parts were kept.",
  empty: "No words were found in this file, so the page starts empty.",
};

function blocksFromWordHtml(html) {
  const source = String(html || "");
  const notes = new Set();
  const blocks = [];
  if (/<(strong|em|b|i|u|s)\b/i.test(source)) notes.add("styling");
  if (/<img\b/i.test(source)) notes.add("pictures");
  for (const part of elements(source, ["h[1-6]", "p", "ul", "ol", "table"])) {
    if (part.name === "ul" || part.name === "ol")
      listItems(part.inner, part.name === "ol" ? "numbered" : "bullet", blocks);
    else if (part.name === "table") {
      const rows = tableRows(part.inner, notes);
      if (rows.length && rows[0].length) blocks.push({ type: "table", rows });
    } else {
      const text = plain(part.inner);
      if (text)
        blocks.push({
          type: part.name === "p" ? "paragraph" : "heading",
          content: text.slice(0, MAX_TEXT),
        });
    }
  }
  if (blocks.length > MAX_BLOCKS) notes.add("too-long");
  if (!blocks.length) notes.add("empty");
  return {
    blocks: blocks.slice(0, MAX_BLOCKS),
    warnings: [...notes].map((code) => NOTE_WORDS[code]),
  };
}

const escape = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ],
  );

// The preview shows the page as Workspace will make it, not as Word showed it.
function previewHtml(blocks) {
  const out = [];
  for (const block of blocks) {
    if (block.type === "heading") out.push(`<h2>${escape(block.content)}</h2>`);
    else if (block.type === "bullet")
      out.push(`<p>• ${escape(block.content)}</p>`);
    else if (block.type === "numbered")
      out.push(`<p>– ${escape(block.content)}</p>`);
    else if (block.type === "table")
      out.push(
        `<table style="border-collapse:collapse">${block.rows
          .map(
            (row) =>
              `<tr>${row.map((cell) => `<td style="border:1px solid #999;padding:4px 8px">${escape(cell)}</td>`).join("")}</tr>`,
          )
          .join("")}</table>`,
      );
    else out.push(`<p>${escape(block.content)}</p>`);
  }
  return `<div style="font-family:sans-serif;padding:16px">${out.join("")}</div>`;
}

module.exports = { blocksFromWordHtml, previewHtml };
