'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('a mistake in a page or workspace name is explained inside the window', () => {
  const html = read('src/index.html');
  const editor = read('src/workspace-editor.js');
  for (const name of ['page', 'rename']) {
    const dialog = html.slice(html.indexOf(`id="workspace-${name}-dialog"`), html.indexOf('</dialog>', html.indexOf(`id="workspace-${name}-dialog"`)));
    assert.match(dialog, new RegExp(`id="workspace-${name}-error"[^>]*role="alert"`));
    assert.ok(editor.includes(`catch(error){$('workspace-${name}-error').textContent=error.message;}`));
  }
});

test('the suggested title of a chosen file has no file extension', () => {
  const source = /\$\('business-resource-title-input'\)\.value=selected\.name\.replace\((\/.+?\/),''\)/.exec(read('src/workspace-editor.js'))[1];
  const withoutExtension = new RegExp(source.slice(1, -1));
  assert.equal('Plan for June.v2.docx'.replace(withoutExtension, ''), 'Plan for June.v2');
  assert.equal('LICENSE'.replace(withoutExtension, ''), 'LICENSE');
});

test('muted text has a contrast of at least 4.5 to 1 on the light backgrounds', () => {
  const luminance = hex => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(x => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const tokens = [...read('src/design-system.css').matchAll(/--bd-(?:ui-|product-)?(?:muted|subtle):\s*(#[0-9a-f]{6})/gi)];
  assert.ok(tokens.length >= 4);
  for (const [token, hex] of tokens) {
    const contrast = (luminance('#eceff6') + 0.05) / (luminance(hex) + 0.05);
    assert.ok(contrast >= 4.5, `${token} has only ${contrast.toFixed(2)}`);
  }
});
