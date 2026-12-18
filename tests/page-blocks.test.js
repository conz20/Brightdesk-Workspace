'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/workspace-service.js');
const blocks = require('../src/page-blocks.js');

const sample = () => {
  let workspace = service.createWorkspace({ name: 'Garden' }, { id: 'w', pageId: 'p' });
  workspace = { ...workspace, pages: [{ ...workspace.pages[0], blocks: [] }] };
  workspace = service.addBlock(workspace, 'p', { type: 'paragraph', content: 'One' }, { id: 'a' });
  return service.addBlock(workspace, 'p', { type: 'paragraph', content: 'Two' }, { id: 'b' });
};
const all = workspace => workspace.pages[0].blocks;

test('the slash menu finds blocks by the start of a word', () => {
  const names = words => blocks.matchBlocks(words).map(block => block.type);
  assert.equal(names('').length, blocks.BLOCKS.length);
  assert.deepEqual(names('tab'), ['table']);
  assert.deepEqual(names('list'), ['bullet', 'numbered', 'checklist']);
  assert.deepEqual(names('zzz'), []);
});

test('short marks at the start of a line choose a block', () => {
  assert.equal(blocks.markBlock('# '), 'heading');
  assert.equal(blocks.markBlock('- '), 'bullet');
  assert.equal(blocks.markBlock('1. '), 'numbered');
  assert.equal(blocks.markBlock('> '), 'quote');
  assert.equal(blocks.markBlock('[] '), 'checklist');
  assert.equal(blocks.markBlock('[ ] '), 'checklist');
  assert.equal(blocks.markBlock('--- '), 'divider');
  assert.equal(blocks.markBlock('#1 priority'), null);
  assert.equal(blocks.markBlock('Price - '), null);
});

test('a block can be added straight after another', () => {
  const next = service.addBlock(sample(), 'p', { type: 'quote', content: 'Between' }, { id: 'c', afterId: 'a' });
  assert.deepEqual(
    all(next).map(block => block.id),
    ['a', 'c', 'b']
  );
});

test('a block changes kind in place', () => {
  const next = service.convertBlock(sample(), 'p', 'a', {
    type: 'numbered',
    content: 'First'
  });
  assert.deepEqual(
    all(next).map(block => [block.id, block.type, block.content]),
    [
      ['a', 'numbered', 'First'],
      ['b', 'paragraph', 'Two']
    ]
  );
});

test('a new table has three empty columns and rows, and keeps what is written in it', () => {
  let workspace = service.convertBlock(sample(), 'p', 'a', { type: 'table' });
  assert.deepEqual(all(workspace)[0].rows, [
    ['', '', ''],
    ['', '', ''],
    ['', '', '']
  ]);
  workspace = service.updateBlock(workspace, 'p', 'a', {
    rows: [['Job', 'Who'], ['Gate']]
  });
  assert.deepEqual(all(workspace)[0].rows, [
    ['Job', 'Who'],
    ['Gate', '']
  ]);
  assert.throws(() => service.updateBlock(workspace, 'p', 'a', { rows: [] }), /table/i);
});

test('tables, quotes and numbered lines survive a backup', () => {
  const backup = require('../src/workspace-backup.js');
  let workspace = service.convertBlock(sample(), 'p', 'a', { type: 'table' });
  workspace = service.updateBlock(workspace, 'p', 'a', {
    rows: [['Job', 'Who']]
  });
  workspace = service.convertBlock(workspace, 'p', 'b', {
    type: 'quote',
    content: 'Well said'
  });
  const { pages } = backup.parseWorkspaceBackup(backup.createWorkspaceBackup([workspace])).workspaces[0];
  assert.deepEqual(pages[0].blocks[0].rows, [['Job', 'Who']]);
  assert.equal(pages[0].blocks[1].type, 'quote');
});
