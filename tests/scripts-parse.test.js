'use strict';

// A single stray bracket in a source file stops the installed program from opening,
// so every script that is shipped must at least be readable by JavaScript.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const source = path.join(__dirname, '..', 'src');

test('every source script can be read by JavaScript', () => {
  const scripts = fs.readdirSync(source).filter(name => /\.(?:js|cjs|mjs)$/.test(name));
  assert.ok(scripts.includes('main.js') && scripts.includes('preload.js'));
  const broken = scripts.filter(name => spawnSync(process.execPath, ['--check', path.join(source, name)]).status !== 0);
  assert.deepEqual(broken, []);
});
