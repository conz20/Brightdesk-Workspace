"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (file) =>
  fs.readFileSync(path.join(__dirname, "..", file), "utf8");

const frame = read("src/frame/frame-window.css");
const styles = read("src/workspace-window.css");
const html = read("src/index.html");

// The colours that the window sets for light and for dark.
const colours = (selector) => {
  const start = frame.indexOf(`${selector} { --bd-ink2:`);
  assert.ok(start >= 0, `${selector} sets no colours`);
  return Object.fromEntries(
    [
      ...frame
        .slice(start, frame.indexOf("}", start))
        .matchAll(/(--bd-[a-z0-9]+):\s*(#[0-9a-f]{3,6})/gi),
    ].map(([, name, value]) => [name, value]),
  );
};
const light = colours("html.bd-window");
const dark = { ...light, ...colours("html.bd-window.bd-dark") };

const luminance = (hex) => {
  const full =
    hex.length === 4 ? `#${[...hex.slice(1)].map((x) => x + x).join("")}` : hex;
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};
// The part between the braces of the one rule with this selector.
const rule = (selector) => {
  const start = styles.indexOf(`\n${selector} {`);
  assert.ok(start >= 0, `no rule for ${selector}`);
  return styles.slice(
    styles.indexOf("{", start) + 1,
    styles.indexOf("}", start),
  );
};
const variable = (body, property) =>
  new RegExp(`(?:^|[;\\s])${property}:\\s*var\\((--bd-[a-z0-9]+)\\)`).exec(
    body,
  )?.[1];
const readable = (text, behind, what) => {
  for (const [mode, set] of [
    ["light", light],
    ["dark", dark],
  ]) {
    const found = contrast(set[text], set[behind]);
    assert.ok(
      found >= 4.5,
      `${what} has a contrast of only ${found.toFixed(2)} in ${mode} mode`,
    );
  }
};

const counts =
  'html.bd-loop .workspace-content > section span[class^="business-"][class$="-count"]';
const empties =
  'html.bd-loop .workspace-content > section [class^="business-"][class$="-empty"]';
const hints = "html.bd-loop :is(input, textarea)::placeholder";

test("the number of Business records can be read in light and dark mode", () => {
  assert.equal(
    [
      ...html.matchAll(
        /<span id="business-[a-z]+-count" class="business-[a-z]+-count">/g,
      ),
    ].length,
    6,
  );
  // Its text takes the colour of the window, so its background has to as well.
  const behind = variable(rule(counts), "background");
  assert.ok(behind, "the background does not follow the window");
  readable("--bd-ink2", behind, "the number of records");
});

test("the message of an empty Business list can be read in light and dark mode", () => {
  assert.equal(
    [
      ...html.matchAll(
        /<(?:div|p) id="business-[a-z-]+-empty" class="business-[a-z]+-empty" hidden>/g,
      ),
    ].length,
    9,
  );
  const text = variable(rule(empties), "color");
  assert.ok(text, "the text does not follow the window");
  for (const behind of ["--bd-field", "--bd-bar"])
    readable(text, behind, "the message");
});

test("the hint in an empty box can be read in light and dark mode", () => {
  const body = rule(hints);
  const text = variable(body, "color");
  assert.ok(text, "the hint does not follow the window");
  assert.match(body, /opacity:\s*1/);
  readable(text, "--bd-field", "the hint");
});

test("the word Delete fits in its button", () => {
  const body = rule(
    "html.bd-loop .workspace-content > section .workspace-delete-action",
  );
  assert.match(body, /(?:^|[;\s])width:\s*auto/);
  assert.match(body, /padding:\s*0 \d+px/);
});
