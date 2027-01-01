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
const vm = require('node:vm');
const { findWords, makePicture, registryRecord, interruptRegistry, legacyWorkspaces, REGISTRY, answerSystemWindows, restoreSystemWindows, answerOpenedFiles, restoreOpenedFiles } = require('../scripts/verify-installed-acceptance.js');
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
    // Windows also has a short name for a folder, such as RUNNER~1. native gives the full one, as the store does.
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

// The check sends these helpers to the program's main process as text, so they must work on their own there.
// What they make belongs to that other context, so it is compared as plain values.
const plain = value => JSON.parse(JSON.stringify(value));
function inFreshMainProcess() {
  const own = { save: async () => ({ canceled: true, own: 'save' }), open: async () => ({ canceled: true, filePaths: [], own: 'open' }) };
  const electron = { dialog: { showSaveDialog: own.save, showOpenDialog: own.open } };
  const context = vm.createContext({});
  const run = (helper, value) => vm.runInContext(`(${helper})`, context)(electron, value);
  return { electron, own, run, asked: () => vm.runInContext('globalThis.brightdeskTestWindows.asked', context) };
}

test('the Save and Open windows are answered in order with the files chosen, and a window nobody expected is cancelled', async () => {
  const main = inFreshMainProcess();
  const window = { id: 1 };
  assert.equal(main.run(answerSystemWindows, { save: ['/work/Backup.bdworkspace'], open: ['/work/Backup.bdworkspace'] }), true);
  const { dialog } = main.electron;
  assert.deepEqual(plain(await dialog.showSaveDialog(window, { defaultPath: 'Brightdesk-Workspace-Backup.bdworkspace', filters: [{ name: 'Brightdesk Workspace backup', extensions: ['bdworkspace'] }] })), { canceled: false, filePath: '/work/Backup.bdworkspace' });
  assert.deepEqual(plain(await dialog.showOpenDialog(window, { properties: ['openFile'], filters: [{ extensions: ['bdworkspace'] }] })), { canceled: false, filePaths: ['/work/Backup.bdworkspace'] });
  assert.deepEqual(plain(await dialog.showSaveDialog(window, { title: 'Unexpected' })), { canceled: true });
  assert.deepEqual(plain(await dialog.showOpenDialog({ title: 'Choose a file to link' })), { canceled: true, filePaths: [] });
  assert.deepEqual(
    plain(main.asked()).map(item => [item.kind, item.answered, item.extensions.join(',')]),
    [
      ['save', '/work/Backup.bdworkspace', 'bdworkspace'],
      ['open', '/work/Backup.bdworkspace', 'bdworkspace'],
      ['save', null, ''],
      ['open', null, '']
    ]
  );
  assert.equal(main.asked()[0].defaultPath, 'Brightdesk-Workspace-Backup.bdworkspace');
  assert.equal(main.asked()[3].title, 'Choose a file to link');
});

test('answering again starts a new list, and the program gets its own windows back afterwards', async () => {
  const main = inFreshMainProcess();
  main.run(answerSystemWindows, { save: ['/work/first.bdworkspace'] });
  await main.electron.dialog.showSaveDialog({}, {});
  main.run(answerSystemWindows, { open: ['/work/first.bdworkspace'] });
  assert.deepEqual(plain(main.asked()), []);
  assert.deepEqual(plain(await main.electron.dialog.showSaveDialog({}, {})), { canceled: true });
  assert.equal(main.run(restoreSystemWindows), true);
  assert.equal(main.electron.dialog.showSaveDialog, main.own.save);
  assert.equal(main.electron.dialog.showOpenDialog, main.own.open);
});

test('putting the windows back without having answered them changes nothing', () => {
  const main = inFreshMainProcess();
  assert.equal(main.run(restoreSystemWindows), false);
  assert.equal(main.electron.dialog.showSaveDialog, main.own.save);
});

// The Word template the check imports, written the same way, must become a heading and a paragraph in Workspace's own
// reader; otherwise "OF-004 Word template import" would wait for words the page can never hold.
test('a Word file written like the check writes it becomes a heading and a paragraph in Workspace', async () => {
  const { Document, Packer, Paragraph, HeadingLevel } = require('docx');
  const { openOfficeFile } = require('../src/file-service');
  const { blocksFromWordHtml } = require('../src/template-to-blocks');
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'workspace-word-template-'));
  try {
    const file = path.join(folder, 'Meeting template.docx');
    const document = new Document({ sections: [{ children: [
      new Paragraph({ text: 'Meeting notes zz1', heading: HeadingLevel.HEADING_1 }),
      new Paragraph({ text: 'Agree the next step zz1' })
    ] }] });
    fs.writeFileSync(file, await Packer.toBuffer(document));
    const { blocks } = blocksFromWordHtml((await openOfficeFile(file)).html);
    assert.deepEqual(blocks.map(block => [block.type, block.content]), [
      ['heading', 'Meeting notes zz1'],
      ['paragraph', 'Agree the next step zz1']
    ]);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test('the check no longer lists opening an Office file as not run, and runs the Word template import instead', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'verify-installed-acceptance.js'), 'utf8');
  assert.doesNotMatch(source, /id: 'OF-004 Office file open'/);
  assert.match(source, /cases\.check\('OF-004 Word template import'/);
});

// The file "OF-003 resource Open window" links through the Choose file button is a .txt file in the check's own folder;
// Workspace's resource list must accept it and point at its real path, or the case would wait for an entry that never comes.
test('a text file chosen like the check chooses it is linked with its real path in the resource list', async () => {
  const { WorkspaceResourceStore } = require('../src/workspace-resource-store');
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'workspace-resource-choose-'));
  try {
    const file = path.join(folder, 'Chosen resource zz1.txt');
    fs.writeFileSync(file, 'Chosen resource words zz1\n');
    const store = new WorkspaceResourceStore(path.join(folder, 'profile'));
    const linked = await store.registerFile(file);
    assert.equal(linked.name, 'Chosen resource zz1.txt');
    assert.equal(await store.resolvePath(linked.id), fs.realpathSync.native(file));
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});

test('the check links a resource through the Open window and then opens it', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'verify-installed-acceptance.js'), 'utf8');
  assert.match(source, /cases\.check\('OF-003 resource Open window'/);
  assert.doesNotMatch(source, /id: 'OF-003 resource Open window'/);
  assert.match(source, /cases\.check\('OF-003 opening a linked file'/);
  assert.doesNotMatch(source, /id: 'OF-003 opening a linked file'/);
  // Windows keeps short folder names (such as RUNNER~1) in fs.realpathSync but not in the native call the resource store
  // uses, so the case must compare with the native one or it fails on Windows only.
  const linking = source.slice(source.indexOf("cases.check('OF-003 resource Open window'"));
  assert.match(linking.slice(0, linking.indexOf('cases.check(', 10)), /realpathSync\.native\(file\)/);
});

// Opening a linked resource hands its file to the system's default program. The check answers that call in the main
// process with the helpers below, sent there as text, so no program is started on the test computer.
test('opening a file with its default program is noted and reported as done, and restoring puts the own call back', async () => {
  const own = async () => 'the own call ran';
  const electron = { shell: { openPath: own } };
  const context = vm.createContext({});
  const run = helper => vm.runInContext(`(${helper})`, context)(electron);
  assert.equal(run(answerOpenedFiles), true);
  assert.equal(await electron.shell.openPath('/work/Notes.txt'), '');
  assert.deepEqual(plain(vm.runInContext('globalThis.brightdeskTestOpened.opened', context)), ['/work/Notes.txt']);
  // Answering again starts a new list but keeps the system's own call to put back.
  run(answerOpenedFiles);
  assert.deepEqual(plain(vm.runInContext('globalThis.brightdeskTestOpened.opened', context)), []);
  assert.equal(run(restoreOpenedFiles), true);
  assert.equal(electron.shell.openPath, own);
});
