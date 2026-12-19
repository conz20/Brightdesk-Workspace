'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const service = require('../src/workspace-service');
const {
  FONT_FAMILIES,
  normalizeFontFamily,
  fontFamilyStack,
  setPageFontFamily,
  getPageFontFamily
} = require('../src/workspace-typography');

const root = path.resolve(__dirname, '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');

test('accepts the eight bundled font families and five local-system Aptos names', () => {
  for (const family of [
    'Inter', 'Roboto', 'Open Sans', 'IBM Plex Sans', 'Playfair Display',
    'Archivo', 'Geist Mono', 'Carter One', 'Aptos', 'Aptos Display',
    'Aptos Mono', 'Aptos Narrow', 'Aptos Serif'
  ]) {
    assert.equal(normalizeFontFamily(family), family);
    assert.ok(FONT_FAMILIES.includes(family));
  }
});

test('accepts any font on the computer or in the Brightdesk font list, in any language', () => {
  for (const family of ['Calibri', 'Noto Sans JP', 'Khmer Busra', 'M PLUS 1p', 'メイリオ']) assert.equal(normalizeFontFamily(family), family);
});

test('rejects unsafe CSS font-family input', () => {
  for (const value of ['Inter"; color: red', 'url(javascript:alert(1))', 'Inter; background:url(x)', '', null, 42]) {
    assert.equal(normalizeFontFamily(value), null);
  }
});

test('builds safe local font stacks with Inter fallback', () => {
  assert.equal(fontFamilyStack('Roboto'), '"Roboto", "Inter", system-ui, sans-serif');
  assert.equal(fontFamilyStack('Aptos Display'), '"Aptos Display", "Inter", system-ui, sans-serif');
  assert.equal(fontFamilyStack('bad;value'), '"Inter", system-ui, sans-serif');
});

test('stores a page font family without changing the page title or content blocks', () => {
  const page = {
    id: 'page-1',
    title: 'Project notes',
    blocks: [{ id: 'block-1', type: 'paragraph', content: 'Keep this text.' }]
  };
  const updated = setPageFontFamily(page, 'IBM Plex Sans');
  assert.equal(updated.fontFamily, 'IBM Plex Sans');
  assert.equal(updated.blocks[0].content, 'Keep this text.');
  assert.equal(page.fontFamily, undefined);
  assert.equal(getPageFontFamily(updated), 'IBM Plex Sans');
});

test('Workspace page font preferences survive service updates and local JSON persistence', () => {
  let workspace = service.createWorkspace({ name: 'Research' }, { now: '2026-12-14T00:00:00.000Z' });
  workspace.pages[0] = setPageFontFamily(workspace.pages[0], 'Playfair Display');
  workspace = service.renamePage(workspace, workspace.pages[0].id, 'Project notes', { now: '2026-12-14T00:01:00.000Z' });
  const restored = JSON.parse(JSON.stringify(workspace));
  assert.equal(restored.pages[0].fontFamily, 'Playfair Display');
  assert.equal(restored.pages[0].blocks[0].content, 'Welcome to your workspace');
});

test('normalizes imported page font values before applying display styles', () => {
  assert.equal(getPageFontFamily({ fontFamily: 'Carter One' }), 'Carter One');
  assert.equal(getPageFontFamily({ fontFamily: 'url(javascript:alert(1))' }), null);
  assert.equal(getPageFontFamily({}), null);
});

test('Workspace loads the typography helper and applies a page font to block content', () => {
  const html = read('src/index.html');
  const editor = read('src/workspace-editor.js');
  assert.ok(html.indexOf('workspace-typography.js') >= 0);
  assert.ok(html.indexOf('workspace-typography.js') < html.indexOf('workspace-editor.js'));
  assert.ok(html.includes('id="workspace-page-font"'));
  assert.ok(editor.includes('workspaceTypography.setPageFontFamily('));
  assert.ok(editor.includes('BrightdeskDocumentText.paint('));
});

test('Workspace README explains page-level typography and local-only Aptos', () => {
  const readme = read('README.md');
  assert.match(readme, /choose a font family for each page/i);
  assert.match(readme, /Aptos is local-system only/i);
});
