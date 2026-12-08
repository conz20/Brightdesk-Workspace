'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const manifest = require('../package.json');
const lock = require('../package-lock.json');

test('ExcelJS keeps its approved version and resolves patched nested unzipper', () => {
  assert.equal(manifest.dependencies?.exceljs, '4.4.0');
  assert.equal(manifest.overrides?.exceljs?.uuid, '11.1.1');
  assert.equal(manifest.overrides?.exceljs?.unzipper, '0.12.5');

  const exceljs = lock.packages?.['node_modules/exceljs'];
  assert.equal(exceljs?.version, '4.4.0');

  const resolvedUnzipper =
    lock.packages?.['node_modules/exceljs/node_modules/unzipper'] ??
    lock.packages?.['node_modules/unzipper'];
  assert.equal(resolvedUnzipper?.version, '0.12.5');
  assert.equal(resolvedUnzipper?.resolved, 'https://registry.npmjs.org/unzipper/-/unzipper-0.12.5.tgz');
  assert.equal(resolvedUnzipper?.integrity, 'sha512-tXYOi9R57Uj/2Z25SOs5RRSzq886MBQj2gY8dPL+xl/kv6s6SvByoKfAtvfVeEuhntWDgjd2o9p2lb4TVPAz0A==');
});
