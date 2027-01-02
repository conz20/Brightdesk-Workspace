"use strict";

// Loaded into the real Brightdesk Workspace before it starts (electron -r). It fills the window with many
// blocks, makes one change and counts how often they are looked up one by one.
const fs = require("node:fs");
const { app, BrowserWindow } = require("electron");
const steps = require("./product-steps");

const WORDS = "One of many";
const COUNT = 500;
const result = { count: COUNT };
app.commandLine.appendSwitch("proxy-server", "127.0.0.1:9");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(check, what) {
  const end = Date.now() + 30000;
  while (Date.now() < end) {
    const value = await check();
    if (value) return value;
    await sleep(200);
  }
  throw new Error(`Timed out waiting for ${what}.`);
}
const showing = (file) =>
  BrowserWindow.getAllWindows().find(
    (w) =>
      !w.isDestroyed() &&
      !w.webContents.isLoading() &&
      w.webContents.getURL().endsWith(file),
  );
const run = (win, code) =>
  win.webContents.executeJavaScript(
    `(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); ${code} })()`,
    true,
  );
const ready = `for (let i = 0; i < 100 && !document.getElementById('${steps.editorId}'); i += 1) await wait(200);`;
const change = (words) =>
  `${ready} ${steps.startNewWork} ${steps.typeWords(words)} await wait(1500);`;

async function changeOneOfMany() {
  const terms = await until(() => showing("terms.html"), "the agreement");
  await run(
    terms,
    `
    for (const e of document.querySelectorAll('*')) if (e.scrollHeight > e.clientHeight) { e.scrollTop = e.scrollHeight; e.dispatchEvent(new Event('scroll')); }
    const tick = document.querySelector('input[type=checkbox]'); if (tick && !tick.checked) tick.click();
    await wait(300); setTimeout(() => document.getElementById('accept').click(), 100);`,
  );
  const product = await until(() => showing("index.html"), "the window");
  await run(product, change(WORDS));
  // The item that was just made is copied, so every item is one the product made itself.
  await run(
    product,
    `
    const saved = JSON.parse(localStorage.getItem('${steps.storageKey}'));
    let found = null;
    (function look(value) {
      if (!value || typeof value !== 'object') return;
      if (Array.isArray(value)) value.forEach(item => { if (item?.id && JSON.stringify(item).includes('${WORDS}')) found = { list: value, item: JSON.stringify(item) }; });
      Object.values(value).forEach(look);
    })(saved);
    for (let n = 1; n < ${COUNT}; n += 1) found.list.push({ ...JSON.parse(found.item), id: crypto.randomUUID() });
    localStorage.setItem('${steps.storageKey}', JSON.stringify(saved));`,
  );
  product.webContents.reload();
  await sleep(1000);
  await until(() => showing("index.html"), "the window with many items");
  await run(product, `${ready} await wait(1500);`);
  await run(product, `window.lookups = 0; for (const kind of [Document, Element]) { const find = kind.prototype.querySelector; kind.prototype.querySelector = function (words) { if (String(words).includes('data-block-id=')) window.lookups += 1; return find.call(this, words); }; }`);
  await run(product, change("And one more"));
  Object.assign(
    result,
    await run(
      product,
      `return { lookups: window.lookups, drawn: document.querySelectorAll('#workspace-block-list .workspace-block').length };`,
    ),
  );
}

app.whenReady().then(async () => {
  try {
    await changeOneOfMany();
  } catch (error) {
    result.error = String(error?.stack || error);
  }
  fs.writeFileSync(
    process.env.BRIGHTDESK_MANY_RESULT,
    JSON.stringify(result, null, 2),
  );
  app.exit(0);
});
