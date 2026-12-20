'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const service = require('../src/workspace-service');
const rust = require('../src/rust-engine');

const page = (id, block) => ({ id, title: id, blocks: [{ type: 'text', content: '', items: [], ...block }] });

test('words in a table are found by JavaScript and by the Rust search alike', () => {
  const workspace = {
    pages: [page('plain', { content: 'nothing here' }), page('table', { type: 'table', rows: [['Name', 'Cost'], ['Harbour hall', '40']] })]
  };
  const found = service.searchPages(workspace, 'HARBOUR').map(item => item.id);
  assert.deepEqual(found, ['table']);

  const fields = workspace.pages.flatMap(item => service.searchFields(item).map(words => [item.id, words]));
  const matched = rust.searchTextMatches('harbour', fields.map(([, words]) => words)).map(index => fields[index][0]);
  assert.deepEqual(service.searchPages(workspace, 'harbour', matched).map(item => item.id), found);
});
