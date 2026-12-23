'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const editor = read('src/workspace-editor.js');

test('a mistake in a page or workspace name is explained inside the window', () => {
  const html = read('src/index.html');
  for (const name of ['page', 'rename']) {
    const start = html.indexOf(`<dialog id="workspace-${name}-dialog"`);
    assert.ok(start > 0, `the ${name} window exists`);
    const dialog = html.slice(start, html.indexOf('</dialog>', start));
    assert.match(dialog, new RegExp(`id="workspace-${name}-error"[^>]*role="alert"`));
    assert.ok(editor.includes(`catch(error){$('workspace-${name}-error').textContent=error.message;}`), `the ${name} window shows its own mistakes`);
    assert.ok(editor.includes(`$('workspace-${name}-error').textContent='';`), `the ${name} window opens without an old mistake`);
  }
});

test('the suggested title of a chosen file has no file extension', () => {
  const [, source] = /\$\('business-resource-title-input'\)\.value=selected\.name\.replace\(\/(.+?)\/,''\)/.exec(editor);
  const extension = new RegExp(source);
  assert.equal('Plan for June.v2.docx'.replace(extension, ''), 'Plan for June.v2');
  assert.equal('LICENSE'.replace(extension, ''), 'LICENSE');
});
