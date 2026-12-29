'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { APP_REPOSITORIES, createAppRepositorySeeds, shouldCopy } = require('../scripts/create-app-repository-seeds');

test('app folders leave out the Rust build output and the built engine, which git never keeps', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-seed-source-'));
  const output = path.join(root, 'out');
  try {
    for (const file of [
      'rust/Cargo.toml',
      'rust/crates/brightdesk-engine/src/lib.rs',
      'rust/target/release/libbrightdesk_engine.so',
      'native/brightdesk_engine.node',
      'native/README.md',
      'src/target/keep.js'
    ]) {
      fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), 'x');
    }
    const copied = file => shouldCopy(path.join(root, file), root, output);
    assert.equal(copied('rust/target'), false, 'the Cargo build folder is not copied');
    assert.equal(copied('rust/target/release/libbrightdesk_engine.so'), false);
    assert.equal(copied('native/brightdesk_engine.node'), false, 'the built engine is not copied');
    assert.equal(copied('rust'), true);
    assert.equal(copied('rust/Cargo.toml'), true);
    assert.equal(copied('rust/crates/brightdesk-engine/src/lib.rs'), true);
    assert.equal(copied('native/README.md'), true);
    assert.equal(copied('src/target'), true, 'only the Cargo build folder is left out, not every folder called target');
    assert.equal(copied('node_modules'), false);
    assert.equal(copied('out'), false, 'the output folder is never copied into itself');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

function collectFiles(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...collectFiles(entryPath));
    else files.push(entryPath);
  }
  return files;
}

test('repository seed catalogue contains exactly the ten approved apps', () => {
  assert.equal(APP_REPOSITORIES.length, 10);
  assert.deepEqual(APP_REPOSITORIES.map(item => item.appId), ['pages','sheets','slides','notes','database','forms','lists','planner','todo','loop']);
  assert.deepEqual(APP_REPOSITORIES.map(item => item.repository), [
    'Brightdesk-Pages','Brightdesk-Sheets','Brightdesk-Decks','Brightdesk-Notes',
    'Brightdesk-Database','Brightdesk-Forms','Brightdesk-Lists','Brightdesk-Planner',
    'Brightdesk-To-Do','Brightdesk-Workspace'
  ]);
});

test('app repository seed exports a locked single-app package with suite source and original artwork', () => {
  const root = path.resolve(__dirname, '..');
  const output = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-app-repos-'));
  try {
    const result = createAppRepositorySeeds({ rootDir: root, outputDir: output });
    assert.equal(result.repositories.length, 10);
    const stalePin = ['24', '22', '3'].join('.');
    const bundleReadme = fs.readFileSync(path.join(output, 'README-START-HERE.md'), 'utf8');
    for (const item of APP_REPOSITORIES) assert.ok(bundleReadme.includes(item.repository), `bundle guide missing ${item.repository}`);
    assert.match(bundleReadme, /Brightdesk-suite remains the complete ten-app desktop suite/);
    for (const item of APP_REPOSITORIES) {
      const destination = path.join(output, item.repository);
      const pkg = JSON.parse(fs.readFileSync(path.join(destination, 'package.json'), 'utf8'));
      const lock = JSON.parse(fs.readFileSync(path.join(destination, 'package-lock.json'), 'utf8'));
      const readme = fs.readFileSync(path.join(destination, 'README.md'), 'utf8');
      const workflow = fs.readFileSync(path.join(destination, '.github', 'workflows', 'standalone-app.yml'), 'utf8');
      const installers = fs.readFileSync(path.join(destination, 'docs', 'DESKTOP-INSTALLERS.md'), 'utf8');
      const privateRunner = fs.readFileSync(path.join(destination, 'scripts', 'brightdesk-private-runner', 'run-private-project-check.sh'), 'utf8');
      assert.equal(pkg.name, item.packageName);
      assert.equal(pkg.brightdeskAppId, item.appId);
      assert.equal(pkg.build.appId, `org.brightdesk.${item.appId}`);
      assert.equal(pkg.build.productName, item.name);
      assert.equal(lock.name, item.packageName);
      assert.equal(lock.packages[''].name, item.packageName);
      assert.ok(pkg.scripts['dist:app:win']);
      assert.ok(pkg.scripts['dist:app:mac']);
      assert.ok(pkg.scripts['dist:app:linux']);
      assert.ok(pkg.scripts['verify:app:win']);
      assert.ok(pkg.scripts['verify:app:mac']);
      assert.ok(pkg.scripts['verify:app:linux']);
      assert.ok(readme.includes(item.name));
      assert.ok(readme.includes('assets/brightdesk-app.svg'));
      assert.ok(fs.statSync(path.join(destination, 'assets', 'brightdesk-app.svg')).size > 0);
      assert.ok(fs.statSync(path.join(destination, 'assets', 'social-preview.svg')).size > 0);
      assert.ok(readme.includes('assets/social-preview.svg'));
      assert.match(readme, /Use Node\.js \*\*26\.14\.0\*\*\./);
      assert.ok(installers.includes(`**${item.name}**`), `${item.repository} installer guide names the wrong product`);
      assert.match(installers, /npm run dist:app:win/);
      assert.match(installers, /npm run dist:app:mac/);
      assert.match(installers, /npm run dist:app:linux/);
      assert.match(privateRunner, /'26\.14\.0'/);
      assert.equal((workflow.match(/node-version: 26\.14\.0/g) || []).length, 2, `${item.repository} must pin both workflow setup steps`);
      assert.match(workflow, /npm run dist:app:\$\{\{ matrix\.platform \}\}/);
      assert.match(workflow, /npm run verify:app:\$\{\{ matrix\.platform \}\}/);
      assert.ok(fs.existsSync(path.join(destination, 'src', 'app.js')));
      assert.ok(fs.existsSync(path.join(destination, 'src', 'main.js')));
      assert.equal(fs.existsSync(path.join(destination, 'rust', 'target')), false);
      assert.equal(fs.existsSync(path.join(destination, 'native', 'brightdesk_engine.node')), false);
    }
    for (const file of collectFiles(output)) {
      if (!/\.(md|yml|yaml|js|json|sh|txt)$/.test(file)) continue;
      const text = fs.readFileSync(file, 'utf8');
      assert.ok(!text.includes(stalePin), `stale Node.js pin in ${path.relative(output, file)}`);
    }
  } finally {
    fs.rmSync(output, { recursive: true, force: true });
  }
});
