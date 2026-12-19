'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('the installers on all three systems carry the Brightdesk icon of this product', () => {
  const root = path.join(__dirname, '..');
  process.env.BRIGHTDESK_APP_ID = require('../package.json').build?.extraMetadata?.brightdeskAppId || 'loop';
  const config = require('../electron-builder.app.config.js');
  for (const system of ['win', 'mac', 'linux']) {
    assert.equal(config[system].icon, 'assets/branding/icons/workspace.svg', system);
    assert.match(fs.readFileSync(path.join(root, config[system].icon), 'utf8'), /<svg\b/);
  }
});

test('the Mac installer always installs in Applications', () => {
  const { execFileSync } = require('node:child_process');
  const config = execFileSync(process.execPath, ['-p', "require('./electron-builder.app.config.js').pkg.isRelocatable"], {
    cwd: require('node:path').join(__dirname, '..'), encoding: 'utf8', env: { ...process.env, BRIGHTDESK_APP_ID: 'loop' }
  });
  assert.equal(config.trim(), 'false');
});
