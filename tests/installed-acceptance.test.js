'use strict';

// The installed acceptance check (scripts/verify-installed-acceptance.js) is only as good as its stand-in internet
// and the Workspace-specific things it relies on. These checks prove the stand-in keeps what each request carried and
// that customer words are found in it, and that the interrupted resource list and the earlier storage format the check
// uses behave as it expects in Workspace's own code.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const { standInInternet } = require('../scripts/verify-offline-work.js');
const { findWords, makePicture, registryRecord, interruptRegistry, legacyWorkspaces, REGISTRY } = require('../scripts/verify-installed-acceptance.js');
const { WorkspaceResourceStore } = require('../src/workspace-resource-store.js');
const { migrateWorkspaces } = require('../src/workspace-service.js');

function send(port, ...parts) {
  return new Promise(resolve => {
    const socket = net.connect(port, '127.0.0.1', async () => {
      for (const part of parts) {
        socket.write(part);
        await new Promise(done => setTimeout(done, 100));
      }
    });
    socket.on('data', () => {});
    socket.on('error', () => {});
    socket.on('close', resolve);
    setTimeout(() => socket.destroy(), 1500);
  });
}

test('customer words in an address, a header or the start of a secure connection are found', async () => {
  const internet = await standInInternet();
  try {
    const marker = 'BDWtestmarker';
    await send(internet.port, `GET http://example.invalid/search?q=${encodeURIComponent(`Note ${marker} alpha`)} HTTP/1.1\r\nHost: example.invalid\r\n\r\n`);
    await send(internet.port, `POST http://example.invalid/ HTTP/1.1\r\nX-Page: ${marker}\r\n\r\n`);
    internet.connected = true;
    // A secure connection begins with a greeting that names the server; a leaking product could hide words there.
    await send(internet.port, 'CONNECT telemetry.invalid:443 HTTP/1.1\r\n\r\n', Buffer.concat([Buffer.from([0x16, 0x03, 0x01]), Buffer.from(`${marker}.telemetry.invalid`)]));
    await send(internet.port, 'CONNECT github.com:443 HTTP/1.1\r\n\r\n', Buffer.from([0x16, 0x03, 0x01, 0x00, 0x05]));

    assert.deepEqual(internet.asked, ['http://example.invalid/search?q=Note%20BDWtestmarker%20alpha', 'http://example.invalid/', 'telemetry.invalid:443', 'github.com:443']);
    const found = findWords(internet.carried, [marker, `Note ${marker} alpha`]);
    assert.deepEqual(
      [...new Set(found.map(item => item.target))],
      ['http://example.invalid/search?q=Note%20BDWtestmarker%20alpha', 'http://example.invalid/', 'telemetry.invalid:443']
    );
    assert.equal(found.some(item => item.target === 'github.com:443'), false);
  } finally {
    internet.close();
  }
});

test('a request without customer words passes', () => {
  assert.deepEqual(findWords([{ target: 'github.com:443', bytes: Buffer.from('CONNECT github.com:443 HTTP/1.1\r\n\r\n') }], ['BDWtestmarker', '/tmp/brightdesk-accept-BDWtestmarker']), []);
});

test('the resource list stopped half way is ignored and the last complete one is read and written again whole', async () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'brightdesk-registry-'));
  try {
    const file = path.join(folder, 'resource BDWtest.txt');
    const spare = path.join(folder, 'spare BDWtest.txt');
    fs.writeFileSync(file, 'words');
    fs.writeFileSync(spare, 'words');
    const [kept, taken, half] = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
    fs.writeFileSync(path.join(folder, REGISTRY), JSON.stringify({ [kept]: registryRecord(file), [taken]: registryRecord(spare) }));
    const leftOver = interruptRegistry(folder, half, registryRecord(file));
    assert.throws(() => JSON.parse(fs.readFileSync(leftOver, 'utf8')), 'the left-over list really is cut short');

    const store = new WorkspaceResourceStore(folder);
    assert.equal(await store.remove(half), false);
    assert.equal(await store.remove(taken), true);
    // The store resolves with the operating system's own real path, which on Windows turns a short
    // folder name such as RUNNER~1 into the full one, so compare with that same resolution.
    assert.equal(await store.resolvePath(kept), fs.realpathSync.native(file));
    assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(folder, REGISTRY), 'utf8'))), [kept]);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test('the earlier Business workspace format the check uses is moved to the current one', () => {
  const words = { legacy: 'Legacy words BDWtest', legacyWorkspace: 'Legacy business BDWtest', legacyProject: 'Legacy project BDWtest' };
  const [moved] = migrateWorkspaces(legacyWorkspaces(words));
  assert.equal(moved.name, words.legacyWorkspace);
  assert.deepEqual(
    moved.pages.map(page => [page.title, page.kind]),
    [
      ['Business overview', 'business-overview'],
      ['Projects', 'business-projects'],
      ['Resources', 'business-resources']
    ]
  );
  assert.deepEqual(moved.projects.map(project => project.title), [words.legacyProject]);
  assert.deepEqual(moved.resources, []);
  assert.equal(moved.pages[0].blocks[0].content, words.legacy);
});

test('the generated picture is a real PNG', () => {
  const picture = makePicture(16, 16);
  assert.deepEqual([...picture.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(picture.readUInt32BE(16), 16);
  assert.equal(picture.subarray(picture.length - 8, picture.length - 4).toString('latin1'), 'IEND');
});
