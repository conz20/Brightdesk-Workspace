const test = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/workspace-service.js');
const parts = require('../src/workspace-components.js');
const backup = require('../src/workspace-backup.js');

const now = new Date('2026-12-20T10:00:00.000Z');
const fresh = () => service.createWorkspace({ name: 'Home', type: 'personal' }, { id: 'w', pageId: 'p', now });
const add = (workspace, type, id, more = {}) => service.addBlock(workspace, 'p', { type, content: 'x', ...more }, { id, now });
const block = (workspace, id) => workspace.pages[0].blocks.find(item => item.id === id);

test('every new part can be added, changed and found by its words', () => {
  let home = fresh();
  for (const type of parts.TYPES) home = add(home, type, type);
  const rows = block(home, 'voting').data.rows;
  home = service.updateBlock(home, 'p', 'voting', {
    data: {
      rows: [
        {
          ...rows[0],
          idea: 'Picnic by the lake',
          votes: ['Ana', 'Ana', ' Ben ']
        },
        rows[1]
      ]
    }
  });
  assert.deepEqual(block(home, 'voting').data.rows[0].votes, ['Ana', 'Ben']);
  assert.equal(service.searchPages(home, 'picnic').length, 1);
  assert.throws(() => service.updateBlock(home, 'p', 'voting', { data: { rows: 'x' } }), /cannot be read/);
  assert.throws(
    () =>
      service.updateBlock(home, 'p', 'board', {
        data: { columns: [], cards: [] }
      }),
    /at least one column/
  );
  const { data } = block(home, 'tracker');
  home = service.updateBlock(home, 'p', 'tracker', {
    data: {
      rows: [{ ...data.rows[0], state: 'finished', date: '2026-13-01' }]
    }
  });
  assert.deepEqual([block(home, 'tracker').data.rows[0].state, block(home, 'tracker').data.rows[0].date], ['not-started', '']);
});

test('a vote counts once for each person and can be taken back', () => {
  let rows = [
    { id: 'a', votes: [] },
    { id: 'b', votes: ['Ana'] }
  ];
  assert.deepEqual(parts.leading(rows), ['b']);
  rows = parts.vote(parts.vote(rows, 'a', 'Ana'), 'a', 'Ben');
  assert.deepEqual([rows[0].votes, parts.leading(rows)], [['Ana', 'Ben'], ['a']]);
  assert.deepEqual(parts.vote(rows, 'a', 'Ana')[0].votes, ['Ben']);
  assert.deepEqual(parts.leading([{ id: 'a', votes: [] }]), []);
});

test('cards move between columns and keep their order', () => {
  const board = parts.clean('board', {
    columns: [
      { id: 'one', name: 'One' },
      { id: 'two', name: 'Two' }
    ],
    cards: [
      { id: 'a', columnId: 'one', text: 'A' },
      { id: 'b', columnId: 'one', text: 'B' },
      { id: 'c', columnId: 'gone', text: 'C' }
    ]
  });
  assert.equal(board.cards[2].columnId, 'one');
  const moved = parts.moveCard(parts.moveCard(board, 'a', 'two'), 'c', 'two', 'a');
  assert.deepEqual(
    moved.cards.map(card => [card.id, card.columnId]),
    [
      ['b', 'one'],
      ['c', 'two'],
      ['a', 'two']
    ]
  );
  assert.deepEqual(parts.table({ type: 'board', data: moved }), [
    ['One', 'Two'],
    ['B', 'C'],
    ['', 'A']
  ]);
  assert.equal(parts.moveCard(board, 'a', 'one', 'a').cards.length, 3);
});

test('code keeps every space, and its pieces are the code again', () => {
  const code = '  if (x) {\n    return "a // b"; // done\n  }\n';
  const home = add(fresh(), 'code', 'c', {
    content: code,
    data: { language: 'javascript' }
  });
  assert.equal(block(home, 'c').content, code);
  assert.equal(block(service.updateBlock(home, 'p', 'c', { content: '' }), 'c').content, '');
  const samples = {
    javascript: code,
    python: 'def f(a):\n    """long\n text"""\n    return a # x',
    html: '<p class="a">Hi & bye</p><!-- x -->',
    css: 'a { max-width: 10px; /* x */ }',
    sql: "SELECT a-b FROM t -- x\nWHERE n = 'y'",
    json: '{"a": "b", "n": 1.5, "t": true}',
    shell: 'echo "$x" # y'
  };
  for (const [language] of parts.LANGUAGES)
    for (const text of Object.values(samples))
      assert.equal(
        parts
          .colour(text, language)
          .map(piece => piece.text)
          .join(''),
        text,
        language
      );
  const kinds = language => Object.fromEntries(parts.colour(samples[language], language).map(piece => [piece.text.trim(), piece.kind]));
  assert.deepEqual([kinds('javascript').return, kinds('javascript')['"a // b"'], kinds('javascript')['// done']], ['keyword', 'string', 'comment']);
  assert.deepEqual(
    [kinds('python').def, kinds('python').f, kinds('sql').SELECT, kinds('css')['max-width'], kinds('json')['"a"'], kinds('json')['"b"']],
    ['keyword', 'call', 'keyword', 'call', 'call', 'string']
  );
});

test('a heading folds the lines under it, and a new line there opens it', () => {
  let home = fresh();
  const [heading, text] = home.pages[0].blocks;
  home = add(home, 'heading', 'h2', { content: 'Second' });
  home = add(home, 'paragraph', 'x', { content: 'Under it' });
  home = service.foldBlock(home, 'p', heading.id, true);
  assert.deepEqual([...parts.foldedLines(home.pages[0].blocks).keys()], [text.id]);
  home = service.foldSections(home, 'p', true);
  assert.deepEqual([...parts.foldedLines(home.pages[0].blocks).keys()], [text.id, 'x']);
  home = service.addBlock(home, 'p', { content: 'New' }, { afterId: 'x', now });
  assert.deepEqual([...parts.foldedLines(home.pages[0].blocks).keys()], [text.id]);
  assert.equal(parts.foldedLines(service.foldSections(home, 'p', false).pages[0].blocks).size, 0);
  assert.throws(() => service.foldBlock(home, 'p', 'x', true), /heading/);
});

test('comments have answers, can be settled, and stay when the line becomes something else', () => {
  let home = add(fresh(), 'paragraph', 'a', { content: 'Hello' });
  home = service.addComment(home, 'p', 'a', { text: ' Is this right? ', by: 'Ana' }, { now });
  const { id, by, text, done } = block(home, 'a').comments[0];
  assert.deepEqual([by, text, done], ['Ana', 'Is this right?', false]);
  home = service.addComment(home, 'p', 'a', { text: 'Yes', by: '', to: id }, { now });
  assert.deepEqual([block(home, 'a').comments[0].replies[0].by, parts.openComments(block(home, 'a'))], ['Me', 1]);
  home = service.convertBlock(home, 'p', 'a', {
    type: 'quote',
    content: 'Hello'
  });
  assert.equal(block(home, 'a').comments.length, 1);
  home = service.settleComment(home, 'p', 'a', id, true);
  assert.equal(parts.openComments(block(home, 'a')), 0);
  const reply = block(home, 'a').comments[0].replies[0].id;
  home = service.deleteComment(home, 'p', 'a', reply);
  assert.equal(block(home, 'a').comments[0].replies.length, 0);
  home = service.deleteComment(home, 'p', 'a', id);
  assert.equal(block(home, 'a').comments, undefined);
  assert.throws(() => service.addComment(home, 'p', 'a', { text: ' ' }), /Write a comment/);
});

test('a backup holds all of it and gives it back', () => {
  let home = fresh();
  for (const type of parts.TYPES) home = add(home, type, type);
  home = service.addComment(home, 'p', 'board', { text: 'Look', by: 'Ana' }, { now });
  home = service.foldSections(home, 'p', true);
  const read = backup.parseWorkspaceBackup(backup.createWorkspaceBackup([home]));
  const [, again] = backup.restoreAsCopies([home], read.workspaces);
  const byType = type => again.pages[0].blocks.find(item => item.type === type);
  for (const type of parts.TYPES) assert.deepEqual(byType(type).data, block(home, type).data);
  assert.equal(byType('board').comments[0].text, 'Look');
  assert.equal(byType('heading').folded, true);
});
