'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const extras = require('../src/workspace-extras.js');
const service = require('../src/workspace-service.js');
const links = require('../src/workspace-links.js');
const backup = require('../src/workspace-backup.js');
const emoji = require('../src/vendor/emoji/emoji-list.js');

const start = () => service.createWorkspace({ name: 'Home' }, { id: 'w', pageId: 'p' });
const add = (w, pageId, id, block) => service.addBlock(w, pageId, block, { id });
const blockOf = (w, pageId, id) => w.pages.find(page => page.id === pageId).blocks.find(block => block.id === id);
const roundTrip = w => backup.parseWorkspaceBackup(backup.createWorkspaceBackup([w])).workspaces[0];

const ROWS = [
  ['Item', 'Price', 'Amount', 'Cost'],
  ['Tea', '4.50', '2', '=[Price]*[Amount]'],
  ['cake', '$1,200', '1', '=B3*C3'],
  ['', '', '', ''],
  ['Milk', '3', '10', '=[price]*[amount]']
];

/* ---------- tables ---------- */
test('a table works out formulas by the name of a column or by its place', () => {
  const { rows } = extras.table({ rows: ROWS });
  assert.deepEqual(
    rows.map(row => row.values[3]),
    ['9', '1200', '', '30']
  );
  assert.equal(extras.table({ rows: [['A'], ['=[Nothing]+1']] }).rows[0].values[0], '#VALUE!');
  assert.equal(extras.table({ rows: [['A'], ['=A2']] }).rows[0].values[0], '#VALUE!');
});

test('a table is sorted by what it shows, and its formulas still mean the same', () => {
  const up = extras.sortRows(ROWS, 3);
  assert.deepEqual(
    up.map(row => row[0]),
    ['Item', 'Tea', 'Milk', 'cake', '']
  );
  assert.equal(up[3][3], '=B4*C4');
  assert.deepEqual(
    extras.table({ rows: up }).rows.map(row => row.values[3]),
    ['9', '30', '1200', '']
  );
  assert.deepEqual(
    extras.sortRows(ROWS, 0, true).map(row => row[0]),
    ['Item', 'Tea', 'Milk', 'cake', '']
  );
});

test('a filter hides rows, never an empty one, and totals count what is shown', () => {
  const block = {
    rows: ROWS,
    filters: [['Tea', 'Milk']],
    totals: ['count', 'average', 'sum', 'sum']
  };
  const shown = extras.table(block);
  assert.deepEqual(
    shown.rows.map(row => row.at),
    [1, 3, 4]
  );
  assert.equal(shown.hidden, 1);
  assert.deepEqual(shown.totals, [
    { kind: 'count', value: 2 },
    { kind: 'average', value: 3.75 },
    { kind: 'sum', value: 12 },
    { kind: 'sum', value: 39 }
  ]);
  assert.deepEqual(extras.valuesIn(ROWS, 0), ['cake', 'Milk', 'Tea']);
  assert.equal(extras.table({ rows: ROWS }).totals, null);
});

test('rows and columns can go, and formulas follow', () => {
  const table = {
    rows: [
      ['A', 'B', 'C'],
      ['1', '2', '=A2+B2'],
      ['3', '4', '=SUM(A2:A3)']
    ],
    totals: ['', 'sum', 'max'],
    filters: [null, ['2'], null]
  };
  const less = extras.deleteRow(table, 1);
  assert.deepEqual(less.rows[1], ['3', '4', '=SUM(A2:A2)']);
  const thin = extras.deleteColumn(table, 0);
  assert.deepEqual(thin.rows, [
    ['B', 'C'],
    ['2', '=#REF!+A2'],
    ['4', '=SUM(#REF!)']
  ]);
  assert.deepEqual(
    [thin.totals, thin.filters],
    [
      ['sum', 'max'],
      [['2'], null]
    ]
  );
  assert.throws(() => extras.deleteColumn({ rows: [['A'], ['1']] }, 0), /one column/);
});

test('a table keeps its totals and filters, also in a backup and a copy', () => {
  let w = add(start(), 'p', 't', { type: 'table', rows: ROWS });
  w = service.updateBlock(w, 'p', 't', {
    totals: ['', '', '', 'sum'],
    filters: [['Tea'], null, null, null]
  });
  assert.deepEqual(blockOf(w, 'p', 't').totals, ['', '', '', 'sum']);
  assert.deepEqual(blockOf(roundTrip(w), 'p', 't').filters, [['Tea'], null, null, null]);
  const copy = service.addBlock(w, 'p', { ...blockOf(w, 'p', 't'), id: undefined }, { id: 'u' });
  assert.deepEqual(blockOf(copy, 'p', 'u').totals, ['', '', '', 'sum']);
  w = service.updateBlock(w, 'p', 't', {
    totals: ['', '', '', 'nonsense'],
    filters: [null, null, null, null]
  });
  assert.deepEqual([blockOf(w, 'p', 't').totals, blockOf(w, 'p', 't').filters], [undefined, undefined]);
  assert.equal(service.searchPages(w, 'cake').length, 1);
});

/* ---------- table of contents ---------- */
test('a table of contents lists the headings of the page', () => {
  const w = add(add(start(), 'p', 'c', { type: 'contents' }), 'p', 'h', {
    type: 'heading',
    content: 'Later'
  });
  const { blocks } = w.pages[0];
  assert.deepEqual(
    extras.contentsOf(blocks).map(line => line.text),
    ['Welcome to your workspace', 'Later']
  );
  assert.equal(blockOf(roundTrip(w), 'p', 'c').type, 'contents');
});

/* ---------- one piece on several pages ---------- */
test('a piece shown on several pages stays the same on all of them', () => {
  let w = service.addPage(start(), { title: 'Two' }, { id: 'q' });
  w = service.addPage(w, { title: 'Three' }, { id: 'r' });
  w = add(w, 'p', 'x', { type: 'checklist', items: ['Milk'] });
  w = service.shareBlock(w, 'p', 'x', 'q', { id: 'y' });
  w = service.shareBlock(w, 'q', 'y', 'r', { id: 'z' });
  assert.deepEqual(
    extras.sharedOn(w, 'p', blockOf(w, 'p', 'x')).map(page => page.id),
    ['q', 'r']
  );
  assert.throws(() => service.shareBlock(w, 'p', 'x', 'q'), /already/);

  const { id } = blockOf(w, 'r', 'z').items[0];
  let next = service.keepSame(w, service.toggleChecklistItem(w, 'r', 'z', id, true));
  assert.deepEqual([blockOf(next, 'p', 'x').items[0].checked, blockOf(next, 'q', 'y').items[0].checked], [true, true]);
  assert.equal(blockOf(w, 'p', 'x').items[0].checked, false);

  // A comment belongs to one page.
  next = service.keepSame(next, service.addComment(next, 'q', 'y', { text: 'Hi' }));
  assert.equal(blockOf(next, 'p', 'x').comments, undefined);
  // Another kind of line goes along as well.
  const turned = service.keepSame(
    next,
    service.convertBlock(next, 'q', 'y', {
      type: 'paragraph',
      content: 'Words'
    })
  );
  assert.deepEqual([blockOf(turned, 'p', 'x').type, blockOf(turned, 'p', 'x').content], ['paragraph', 'Words']);
  assert.ok(blockOf(roundTrip(turned), 'p', 'x').shareId);

  const alone = service.letGoBlock(turned, 'r', 'z');
  const after = service.keepSame(alone, service.updateBlock(alone, 'r', 'z', { content: 'Mine' }));
  assert.equal(blockOf(after, 'p', 'x').content, 'Words');
  // The last two are freed together.
  assert.equal(blockOf(service.letGoBlock(alone, 'p', 'x'), 'q', 'y').shareId, undefined);
});

/* ---------- pages that link here ---------- */
test('the lines that name a page are shown with it', () => {
  let w = service.addPage(start(), { title: 'Trips' }, { id: 't' });
  w = add(w, 'p', 'a', {
    type: 'paragraph',
    content: 'See @Trips for the plan'
  });
  w = add(w, 'p', 'b', {
    type: 'checklist',
    items: ['Book @Trips', 'Nothing']
  });
  assert.deepEqual(
    links.linksTo(w, 't').map(({ page, lines }) => [page.id, lines.map(line => [line.blockId, line.text])]),
    [
      [
        'p',
        [
          ['a', 'See @Trips for the plan'],
          ['b', 'Book @Trips']
        ]
      ]
    ]
  );
});

/* ---------- find ---------- */
test('words are found whatever their size, and signs are only signs', () => {
  assert.deepEqual(extras.placesOf('Tea, tea and TEA.', 'tea'), [
    [0, 3],
    [5, 8],
    [13, 16]
  ]);
  assert.deepEqual(extras.placesOf('a.b axb', 'a.b'), [[0, 3]]);
  assert.deepEqual(extras.placesOf('Café É', 'é'), [
    [3, 4],
    [5, 6]
  ]);
  assert.deepEqual(extras.placesOf('x', ' '), []);
});

/* ---------- emojis ---------- */
test('emojis are found by name, and only after a colon that asks for one', () => {
  const list = emoji.groups.flatMap(group => group.list);
  assert.ok(list.length > 1500);
  assert.equal(extras.findEmojis(list, 'cat')[0].name, 'cat');
  assert.ok(extras.findEmojis(list, 'birthday').some(item => item.sign === '🎂'));
  assert.deepEqual(extras.findEmojis(list, 'zzzz'), []);
  assert.equal(extras.askedEmoji('Well done :par'), 'par');
  for (const text of ['10:30', 'Note: yes', 'http:ab', ':p', 'Time :30']) assert.equal(extras.askedEmoji(text), null);
});

/* ---------- icons, covers and favourites ---------- */
test('a page keeps its icon, cover and place among the favourites', () => {
  let w = service.setLooks(start(), 'p', {
    icon: '🌴',
    favourite: true,
    cover: { kind: 'drawn', id: 'sea' }
  });
  const page = roundTrip(w).pages[0];
  assert.deepEqual([page.icon, page.favourite, page.cover], ['🌴', true, { kind: 'drawn', id: 'sea' }]);
  w = service.setLooks(w, 'p', {
    cover: { kind: 'photo', picture: { id: 'pic', name: 'Beach.png' } }
  });
  assert.deepEqual(service.picturesIn([w]), ['pic']);
  w = service.setLooks(w, 'p', { icon: '', favourite: false, cover: null });
  assert.deepEqual([w.pages[0].icon, w.pages[0].favourite, w.pages[0].cover], [undefined, undefined, undefined]);
  assert.throws(() => service.setLooks(w, 'p', { icon: 'word' }), /icon/);
  assert.throws(() => service.setLooks(w, 'p', { cover: { kind: 'drawn', id: 'nope' } }), /cover/);
});
