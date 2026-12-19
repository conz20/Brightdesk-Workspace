'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/workspace-service.js');
const links = require('../src/workspace-links.js');
const backup = require('../src/workspace-backup.js');

// Home > Trips > Norway, and Recipes beside Home.
function home() {
  let next = service.createWorkspace({ name: 'Home', type: 'personal' }, { id: 'w', pageId: 'home' });
  next = service.renamePage(next, 'home', 'Home');
  next = service.addPage(next, { title: 'Trips', parentId: 'home' }, { id: 'trips' });
  next = service.addPage(next, { title: 'Recipes' }, { id: 'recipes' });
  return service.addPage(next, { title: 'Norway', parentId: 'trips' }, { id: 'norway' });
}
const shape = (workspace, closed) => links.pageTree(workspace.pages, closed).map(row => `${'-'.repeat(row.depth)}${row.page.title}`);
const PICTURE = { id: 'pic', name: 'fjord.png' };
const DATA = 'data:image/png;base64,iVBORw0KGgo=';

test('pages sit inside other pages, in order', () => {
  assert.deepEqual(shape(home()), ['Home', '-Trips', '--Norway', 'Recipes']);
  assert.deepEqual(shape(home(), new Set(['trips'])), ['Home', '-Trips', 'Recipes']);
  assert.deepEqual(
    links.pathTo(home().pages, 'norway').map(page => page.id),
    ['home', 'trips']
  );
  assert.throws(() => service.addPage(home(), { title: 'Lost', parentId: 'nowhere' }), /not found/i);
});

test('a page can move, but never into itself or a page inside it', () => {
  assert.deepEqual(shape(service.movePage(home(), 'trips', 'recipes')), ['Home', 'Recipes', '-Trips', '--Norway']);
  assert.deepEqual(shape(service.movePage(home(), 'norway', '')), ['Home', '-Trips', 'Recipes', 'Norway']);
  assert.throws(() => service.movePage(home(), 'home', 'norway'), /inside itself/i);
  assert.throws(() => service.movePage(home(), 'home', 'home'), /inside itself/i);
});

test('deleting a page keeps the pages inside it', () => {
  assert.deepEqual(shape(service.deletePage(home(), 'trips')), ['Home', '-Norway', 'Recipes']);
  assert.deepEqual(shape(service.deletePage(home(), 'home')), ['Trips', '-Norway', 'Recipes']);
});

test('pages that point at each other or at nothing are still shown', () => {
  const pages = [
    { id: 'a', title: 'A', parentId: 'b' },
    { id: 'b', title: 'B', parentId: 'a' },
    { id: 'c', title: 'C', parentId: 'gone' }
  ];
  assert.deepEqual(
    links
      .pageTree(pages)
      .map(row => row.page.id)
      .sort(),
    ['a', 'b', 'c']
  );
});

test('mentions of pages, people and dates are found in the words', () => {
  const names = {
    pages: [
      { id: 't', title: 'Trips' },
      { id: 't2', title: 'Trips 2027' }
    ],
    people: ['Sam Lee']
  };
  const found = text =>
    links
      .segments(text, names)
      .filter(part => part.kind)
      .map(part => [part.kind, part.text, part.id]);
  assert.deepEqual(found('See @Trips 2027 with @Sam Lee on @21 Dec 2026.'), [
    ['page', '@Trips 2027', 't2'],
    ['person', '@Sam Lee', undefined],
    ['date', '@21 Dec 2026', undefined]
  ]);
  assert.deepEqual(found('mail@Trips, @Tripsy and @nobody'), [], 'part of a longer word is not a mention');
  assert.equal(
    links
      .segments('a @Trips b', names)
      .map(part => part.text)
      .join(''),
    'a @Trips b',
    'no words are lost'
  );
});

test('the list of names opens for "@" and stays away once a name is complete', () => {
  const names = { pages: [{ id: 't', title: 'Trips' }], people: [] };
  assert.equal(links.askedFor('See @', names), '');
  assert.equal(links.askedFor('See @Tr', names), 'Tr');
  assert.equal(links.askedFor('See @Trips', names), 'Trips');
  assert.equal(links.askedFor('See @Trips and read', names), null);
  assert.equal(links.askedFor('See @Trips and @re', names), 're');
  assert.equal(links.askedFor('me@home', names), null);
});

test('renaming a page renames its mentions and nothing else', () => {
  let next = service.addBlock(home(), 'recipes', { type: 'paragraph', content: 'Food for @Trips, not @Tripsy. Trips!' }, { id: 'b' });
  next = service.addBlock(next, 'recipes', { type: 'checklist', items: ['Pack for @Trips'] }, { id: 'c' });
  next = service.renamePage(next, 'trips', 'Journeys');
  const { blocks } = next.pages.find(page => page.id === 'recipes');
  assert.equal(blocks[0].content, 'Food for @Journeys, not @Tripsy. Trips!');
  assert.equal(blocks[1].items[0].text, 'Pack for @Journeys');
  assert.deepEqual(
    links.mentioning(next, 'trips').map(page => page.id),
    ['recipes']
  );
});

test('people are kept once, whatever the capitals', () => {
  let next = service.addPerson(home(), ' Sam Lee ');
  next = service.addPerson(next, 'sam lee');
  assert.deepEqual(next.people, ['Sam Lee']);
  assert.throws(() => service.addPerson(next, ' '), /required/i);
});

test('a picture is a line of its own, with a caption that may be empty', () => {
  let next = service.addBlock(home(), 'norway', { type: 'picture', picture: PICTURE }, { id: 'b' });
  next = service.updateBlock(next, 'norway', 'b', {
    content: 'The fjord',
    width: 50
  });
  const block = next.pages.find(page => page.id === 'norway').blocks[0];
  assert.deepEqual([block.type, block.content, block.picture], ['picture', 'The fjord', { ...PICTURE, width: 50 }]);
  assert.equal(service.updateBlock(next, 'norway', 'b', { content: '' }).pages.find(page => page.id === 'norway').blocks[0].content, '');
  assert.throws(() => service.updateBlock(next, 'norway', 'b', { width: 3 }), /size/i);
  assert.throws(() => service.addBlock(home(), 'norway', { type: 'picture' }), /picture/i);
  assert.deepEqual(service.picturesIn([next]), ['pic']);
});

test('a backup carries pages inside pages, people and the pictures themselves', () => {
  let next = service.addPerson(home(), 'Sam Lee');
  next = service.addBlock(next, 'norway', { type: 'picture', content: 'Fjord', picture: PICTURE }, { id: 'b' });
  const withData = structuredClone(next);
  withData.pages.find(page => page.id === 'norway').blocks[0].picture.data = DATA;
  const { workspaces } = backup.parseWorkspaceBackup(backup.createWorkspaceBackup([withData]));
  const [, copy] = backup.restoreAsCopies([next], workspaces);
  assert.deepEqual(shape(copy), ['Home', '-Trips', '--Norway', 'Recipes']);
  assert.ok(
    copy.pages.every(page => !['home', 'trips', 'norway', 'recipes'].includes(page.parentId)),
    'the copy points at its own pages'
  );
  assert.deepEqual(copy.people, ['Sam Lee']);
  assert.deepEqual(copy.pages.find(page => page.title === 'Norway').blocks[0].picture, { ...PICTURE, width: 100, data: DATA });
});

test('a backup refuses anything in a picture that is not a picture', () => {
  for (const data of ['javascript:alert(1)', 'data:text/html;base64,AAAA', 'data:image/svg+xml;base64,AAAA', 'https://example.com/a.png']) {
    const next = service.addBlock(home(), 'norway', { type: 'picture', picture: PICTURE }, { id: 'b' });
    next.pages.find(page => page.id === 'norway').blocks[0].picture.data = data;
    assert.throws(() => backup.createWorkspaceBackup([next]), /picture/i, data);
  }
});

test('a damaged backup cannot lose a page in a circle', () => {
  const next = structuredClone(home());
  next.pages.find(page => page.id === 'home').parentId = 'norway';
  const [copy] = backup.parseWorkspaceBackup(backup.createWorkspaceBackup([next])).workspaces;
  assert.equal(shape(copy).length, 4);
  assert.ok(copy.pages.some(page => !page.parentId));
});
