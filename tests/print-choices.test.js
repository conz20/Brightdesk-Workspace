// What can be printed, and what then lands on the paper. The Print page itself is tested in Brightdesk-Printing.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { create } = require('../src/workspace-print.js');

const make = (tag, { text, ...more } = {}, children = []) => ({ tag, text, style: {}, children, ...more });
const cells = [];
const printTable = (headings, rows) => ({ tag: 'table', headings, rows, style: {}, querySelectorAll: () => cells });
const ids = printing => printing.scopes().map(scope => scope.id);
const texts = parts => parts.filter(part => part.text).map(part => part.text);

test('every choice has a word in every language', () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/workspace-print.js'), 'utf8');
  const shown = [...source.matchAll(/\b(?:caption|note): '((?:[^'\\]|\\.)+)'/g)].map(match => match[1]);
  assert.ok(shown.length >= 3);
  const folder = path.join(__dirname, '../src/window-words');
  for (const file of fs.readdirSync(folder)) {
    const words = JSON.parse(fs.readFileSync(path.join(folder, file), 'utf8'));
    for (const english of shown) assert.ok(words[english], `${file}: ${english}`);
  }
});

function start({ open = true } = {}) {
  const pages = [
    { id: 'one', blocks: [{ type: 'picture', picture: { id: 'p1' } }] },
    { id: 'two', blocks: [{ type: 'picture', picture: { id: 'p2' } }] },
    { id: 'three' }
  ];
  const seen = { at: 'two', loaded: [], fail: false };
  const printing = create({
    isOpen: () => open,
    page: () => pages.find(page => page.id === seen.at),
    workspace: () => ({ pages }),
    openPage: id => (seen.at = id),
    draw: () => {
      if (seen.fail && seen.at === 'three') throw new Error('broken');
      return [make('h1', { text: seen.at })];
    },
    loadPictures: async wanted => (seen.loaded = wanted)
  });
  return { printing, seen };
}

test('the whole workspace is every page on a new sheet, and the open page stays open', async () => {
  const { printing, seen } = start();
  assert.deepEqual(ids(printing), ['page', 'workspace']);
  await printing.choose('page');
  assert.deepEqual([texts(printing.printed()), seen.loaded], [['two'], ['p2']]);
  await printing.choose('workspace');
  assert.deepEqual(seen.loaded, ['p1', 'p2']);
  const parts = printing.printed();
  assert.deepEqual(texts(parts), ['one', 'two', 'three']);
  assert.deepEqual(
    parts.map(part => part.style.breakBefore),
    [undefined, 'page', 'page']
  );
  assert.equal(seen.at, 'two');
});

test('the open page comes back when a page cannot be drawn, and Home has no choice', async () => {
  const { printing, seen } = start();
  await printing.choose('workspace');
  seen.fail = true;
  assert.throws(() => printing.printed(), /broken/);
  assert.equal(seen.at, 'two');
  assert.deepEqual(ids(start({ open: false }).printing), []);
});
