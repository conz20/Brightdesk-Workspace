'use strict';

// Runs the offline acceptance cases of the Brightdesk offline-first test matrix against the INSTALLED Brightdesk
// Workspace, the program a customer gets from the installer. The internet is replaced by a stand-in that refuses every
// request (or, once "connected", lets a secure connection begin and then hangs up) and keeps the first bytes of
// each one, so the check can prove which places were asked for and that no customer words went with them.
//
// Cases (see docs/architecture/OFFLINE_FIRST_TEST_EXECUTION_MATRIX.md in Brightdesk-suite):
//   OF-003 a project page with a note, a checklist and tasks; a Business workspace with a project and a linked
//          resource; local page, project and resource search; dictation with the bundled speech model
//   OF-004 a local picture added through the real file field, and a Workspace backup made and read back locally;
//          Home > Back up saves the backup file through the system's Save window, and Home > Restore a backup on
//          another customer's Workspace opens it through the system's Open window
//   OF-005 a resource list stopped half way through being written is ignored and the last complete one is used
//   OF-007 the update check and an optional font download fail cleanly while work carries on and saves
//   OF-008 after reconnecting, the optional action works again and nothing is repeated by itself
//   OF-010 unique marker words in pages, file names and folders never appear in any request
//   OF-011 bundled fonts, dictionaries and language packs work offline; a missing resource only affects itself
//   OF-012 a Business workspace kept in the earlier storage format is moved to the current one offline
//
// usage: node scripts/verify-installed-acceptance.js <path to the installed program> [--report=<file>] [--label=<text>]

const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');

const { UPDATE_HOSTS, FONT_HOST, Page, until, pause, standInInternet, freePort, start, cutPower, leaveHome } = require('./verify-offline-work.js');

// Where Workspace keeps its workspaces, pages and blocks (Chromium local storage of the window).
const STORE = 'brightdesk-workspaces-v1';
// Where Workspace keeps the list of linked local files (src/workspace-resource-store.js).
const REGISTRY = 'workspace-resource-registry.json';

// Looks for any of the words in what the stand-in internet received, in the spellings a request could carry them.
function findWords(carried, words) {
  const found = [];
  for (const { target, bytes } of carried) {
    const texts = [bytes.toString('latin1'), bytes.toString('utf8'), bytes.toString('utf16le')];
    for (const word of words) {
      const spellings = [word, encodeURIComponent(word), word.replace(/ /g, '+')];
      if (texts.some(text => spellings.some(spelling => text.includes(spelling)))) found.push({ target, word });
    }
  }
  return found;
}

// A small, real PNG picture (red and blue stripes), made here so no picture has to be fetched.
function makePicture(width = 16, height = 16) {
  const rows = [];
  for (let y = 0; y < height; y += 1) {
    rows.push(0);
    for (let x = 0; x < width; x += 1) rows.push(...(y % 4 < 2 ? [200, 30, 30] : [30, 30, 200]));
  }
  const chunk = (type, data) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const named = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const check = Buffer.alloc(4);
    check.writeUInt32BE(zlib.crc32(named));
    return Buffer.concat([length, named, check]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(Buffer.from(rows))), chunk('IEND', Buffer.alloc(0))]);
}

// The record Workspace's resource store writes for a file chosen in the Open window (registerFile).
function registryRecord(file) {
  const real = fs.realpathSync(file);
  return { path: real, name: path.basename(real), extension: path.extname(real).toLowerCase(), registeredAt: new Date().toISOString() };
}

// Leaves what the resource store's writer leaves when it is stopped before its final rename: a half-written
// "<list>.<id>.tmp" beside the complete list. The half-written list names a file the complete one does not.
function interruptRegistry(profile, halfId, record) {
  const whole = `${JSON.stringify({ [halfId]: record }, null, 2)}\n`;
  const file = path.join(profile, `${REGISTRY}.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(file, whole.slice(0, Math.floor(whole.length / 2)));
  return file;
}

// A Business workspace as Workspace kept it before pages had kinds and before the Resources page existed.
function legacyWorkspaces(words) {
  const at = '2026-06-01T09:00:00.000Z';
  return [
    {
      id: 'workspace-legacy-1',
      name: words.legacyWorkspace,
      type: 'business',
      description: '',
      pages: [
        { id: 'page-legacy-1', title: 'Business overview', blocks: [{ id: 'block-legacy-1', type: 'paragraph', content: words.legacy, items: [] }], createdAt: at, updatedAt: at },
        { id: 'page-legacy-2', title: 'Projects', blocks: [{ id: 'block-legacy-2', type: 'heading', content: 'Projects', items: [] }], createdAt: at, updatedAt: at }
      ],
      projects: [{ id: 'project-legacy-1', title: words.legacyProject, description: '', status: 'in-progress', priority: 'high', dueDate: '2027-02-01', createdAt: at, updatedAt: at }],
      createdAt: at,
      updatedAt: at
    }
  ];
}

// Answers the system's Open and Save windows inside the program's main process, as a person would, with the files this
// check chose. It runs there through Node's inspector (--inspect), so nothing in Brightdesk Workspace is changed for the
// test. Each chosen file answers one window, in order; any other window is cancelled. Every window asked for is noted,
// so the check sees which windows Workspace really opened.
function answerSystemWindows(electron, chosen) {
  const { dialog } = electron;
  const store = (globalThis.brightdeskTestWindows ||= { own: { save: dialog.showSaveDialog, open: dialog.showOpenDialog } });
  store.asked = [];
  const queue = { save: [...(chosen?.save || [])], open: [...(chosen?.open || [])] };
  const reply = kind => async (...given) => {
    const options = given.length > 1 ? given[given.length - 1] || {} : given[0] || {};
    const file = queue[kind].shift() || null;
    store.asked.push({
      kind,
      title: String(options.title || ''),
      defaultPath: String(options.defaultPath || ''),
      extensions: (options.filters || []).flatMap(filter => filter.extensions || []),
      answered: file
    });
    if (!file) return kind === 'save' ? { canceled: true } : { canceled: true, filePaths: [] };
    return kind === 'save' ? { canceled: false, filePath: file } : { canceled: false, filePaths: [file] };
  };
  dialog.showSaveDialog = reply('save');
  dialog.showOpenDialog = reply('open');
  return true;
}

// Puts the program's own Open and Save windows back.
function restoreSystemWindows(electron) {
  const store = globalThis.brightdeskTestWindows;
  if (!store) return false;
  electron.dialog.showSaveDialog = store.own.save;
  electron.dialog.showOpenDialog = store.own.open;
  return true;
}

// Opening a linked resource hands its file to the system's default program. This answers that call inside the
// program's main process instead: the file is noted and reported as opened, and nothing on this computer is started.
function answerOpenedFiles(electron) {
  const { shell } = electron;
  const store = (globalThis.brightdeskTestOpened ||= { own: shell.openPath });
  store.opened = [];
  shell.openPath = async file => {
    store.opened.push(String(file));
    return '';
  };
  return true;
}

// Puts the system's own way of opening a file back.
function restoreOpenedFiles(electron) {
  const store = globalThis.brightdeskTestOpened;
  if (!store) return false;
  electron.shell.openPath = store.own;
  return true;
}

const inMain = action => `value => (${action})(process.mainModule.require('electron'), value)`;

// Reaches the program's main process, answers its windows with the files chosen, runs the steps, and always puts the
// program's own windows back. Without the main process the steps are recorded as not run, never as passed.
async function withSystemWindows(page, chosen, steps) {
  let main;
  try {
    main = await Page.open(page.mainPort, /./, 'node');
  } catch (error) {
    return { notRun: `The program's main process could not be reached with --inspect (${error.message}), so the system's Save and Open windows could not be answered.` };
  }
  try {
    await main.run(inMain(answerSystemWindows), chosen);
    return await steps(() => main.run('() => globalThis.brightdeskTestWindows.asked'));
  } finally {
    await main.run(inMain(restoreSystemWindows)).catch(() => {});
    main.close();
  }
}

class Cases {
  constructor() {
    this.results = [];
  }

  record(id, result, observed) {
    this.results.push({ id, result, observed });
    console.log(`${id}: ${result} - ${observed}`);
  }

  async check(id, what, steps) {
    try {
      const observed = await steps();
      // A known product gap is recorded as one, without stopping the rest; it is never counted as a pass.
      if (observed?.gap) this.record(id, 'Gap', observed.gap);
      else if (observed?.notRun) this.record(id, 'Not run', observed.notRun);
      else this.record(id, 'Pass', observed || what);
    } catch (error) {
      this.record(id, 'Fail', `${what}: ${error.message}`);
    }
  }

  failed() {
    return this.results.filter(item => item.result === 'Fail');
  }
}

// Keeps the window's own messages (such as "a file window opened") as well as the answers the Page helper waits for.
function listen(page) {
  page.events = [];
  page.socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.method) page.events.push(message);
  });
}

// Accepts the Terms when the program asks for them (Linux packages do on first launch) and opens the work window.
async function openProduct(program, profile, internet) {
  const port = await freePort();
  const mainPort = await freePort();
  const child = start(program, profile, port, internet.port, [`--inspect=127.0.0.1:${mainPort}`]);
  const first = await Page.open(port, /(terms|index)\.html/i);
  if (/terms\.html/i.test(first.url)) {
    await until('the Terms', () =>
      first.run(`() => {
      const agree = document.querySelector('#agree');
      if (!agree) return false;
      agree.checked = true;
      agree.dispatchEvent(new Event('change', { bubbles: true }));
      const accept = document.querySelector('#accept');
      if (accept.disabled) return false;
      setTimeout(() => accept.click(), 50);
      return true;
    }`)
    );
  }
  first.close();
  const page = await Page.open(port, /index\.html/i);
  listen(page);
  await until(
    'Brightdesk Workspace to finish opening',
    () => page.run("() => document.readyState === 'complete' && !!window.BrightdeskWorkspaceUI && !!document.getElementById('workspace-page-search') && window.BrightdeskFrame?.isStarted() === true"),
    60
  );
  await pause(1500);
  await leaveHome(page);
  page.mainPort = mainPort;
  return { child, page };
}

const kept = page => page.run(`() => localStorage.getItem(${JSON.stringify(STORE)}) || ''`);
const workspaces = async page => JSON.parse((await kept(page)) || '[]');

// Opens a page from the side list, as a click on it does.
const openPageNamed = (page, title) =>
  until(`the page "${title}" in the side list`, () =>
    page.run(`title => {
      const item = [...document.querySelectorAll('#workspace-page-list .workspace-page-item')].find(button => button.textContent.trim() === title);
      if (!item) return false;
      item.click();
      return document.getElementById('workspace-page-title')?.textContent.trim() === title || !document.getElementById('workspace-content').hidden;
    }`, title)
  );

// Types into the page search box and answers how many pages the side list keeps.
async function searchPages(page, words) {
  return page.run(`async words => {
    const wait = ms => new Promise(done => setTimeout(done, ms));
    const box = document.getElementById('workspace-page-search');
    const pagesFor = async text => {
      box.value = text;
      box.dispatchEvent(new Event('input', { bubbles: true }));
      await wait(800);
      return document.querySelectorAll('#workspace-page-list .workspace-page-item').length;
    };
    if (await pagesFor('zzqx-no-such-words-zzqx') !== 0) throw new Error('Page search did not filter the page list.');
    const found = await pagesFor(words);
    box.value = '';
    box.dispatchEvent(new Event('input', { bubbles: true }));
    return found;
  }`, words);
}

// Whether a Business list (projects or resources) shows a card with this title; the titles are edit boxes.
const listShows = (page, list, title) => page.run(`(list, title) => [...document.querySelectorAll('#' + list + ' input[type="text"]')].some(box => box.value === title)`, list, title);

// Adds a text block through the page's own Add block form, as its Add text line does.
const addText = (page, words) =>
  page.run(`words => {
    document.getElementById('workspace-block-type').value = 'paragraph';
    const content = document.getElementById('workspace-block-content');
    content.value = words;
    content.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('workspace-add-block').requestSubmit();
    return [...document.querySelectorAll('#workspace-block-list .workspace-block-content')].some(box => (box.value || '').includes(words));
  }`, words);

// The last block of a type on the open page.
const lastBlock = (page, type) => page.run(`type => { const ids = window.BrightdeskWorkspaceUI.page().blocks.filter(block => block.type === type).map(block => block.id); const id = ids[ids.length - 1]; return id && document.querySelector('#workspace-block-list [data-block-id="' + id + '"]') ? id : null; }`, type);

// Presses one of the product's own buttons by its id, as the side list and home view do.
const pressButton = (page, id) =>
  until(`the ${id} button`, () =>
    page.run(`id => {
      const button = document.getElementById(id);
      if (!button || button.disabled || button.hidden) return false;
      button.click();
      return true;
    }`, id)
  );

// Goes to the personal workspace that holds the project page and opens the page from the side list.
async function openProjectPage(page, title) {
  await pressButton(page, 'workspace-context-personal');
  await openPageNamed(page, title);
  await until('the project page', () => page.run(`title => window.BrightdeskWorkspaceUI.page()?.title === title && document.getElementById('workspace-add-block').hidden === false`, title), 15);
}

// One second of a quiet tone, made here, so dictation has real sound to work on without a microphone. Loading the
// speech model can take longer than one window request may wait, so the window keeps the answer until it is asked.
const DICTATE = `() => {
  window.brightdeskAcceptanceDictation = null;
  (async () => {
    const sound = new Float32Array(16000);
    for (let i = 0; i < sound.length; i += 1) sound[i] = 0.05 * Math.sin((2 * Math.PI * 220 * i) / 16000);
    await window.brightdesk.startSpeech();
    try {
      const words = await window.brightdesk.recogniseSpeech(sound);
      return { started: true, answered: typeof words === 'string', words };
    } finally {
      await window.brightdesk.stopSpeech();
    }
  })().then(
    answer => { window.brightdeskAcceptanceDictation = answer; },
    error => { window.brightdeskAcceptanceDictation = { error: String(error?.message || error) }; }
  );
  return true;
}`;

async function main() {
  const program = process.argv[2] && path.resolve(process.argv[2]);
  if (!program || !fs.existsSync(program)) throw new Error('Give the path of the installed program.');
  const reportFile = process.argv.find(item => item.startsWith('--report='))?.slice('--report='.length);
  const label = process.argv.find(item => item.startsWith('--label='))?.slice('--label='.length) || 'installed program';

  const M = `BDW${crypto.randomBytes(5).toString('hex')}`;
  // Every place customer words appear: pages, blocks, names, files, and the folders on this computer.
  const words = {
    project: `Project ${M}`,
    note: `Note ${M} alpha`,
    item: `Check item ${M}`,
    task: `Task ${M}`,
    business: `Business ${M}`,
    businessProject: `Client project ${M}`,
    resource: `Resource ${M}`,
    typedWhileFailing: `Typed while offline ${M}`,
    legacy: `Legacy words ${M}-legacy`,
    legacyWorkspace: `Legacy business ${M}`,
    legacyProject: `Legacy project ${M}`,
    templateHeading: `Meeting notes ${M}`,
    templateLine: `Agree the next step ${M}`
  };
  const work = fs.mkdtempSync(path.join(os.tmpdir(), `brightdesk-accept-${M}-`));
  const profile = path.join(work, 'customer');
  const legacyProfile = path.join(work, 'earlier-customer');
  // Another customer's Workspace, where the saved backup is restored.
  const otherProfile = path.join(work, 'other-computer');
  const backupFolder = path.join(work, `Saved ${M}`);
  const backupFile = path.join(backupFolder, `Backup ${M}.bdworkspace`);
  let backupSaved = null;
  const pictureFile = path.join(work, `picture ${M}.png`);
  fs.writeFileSync(pictureFile, makePicture());
  const resourceFile = path.join(work, `resource ${M}.txt`);
  fs.writeFileSync(resourceFile, `Resource words ${M}-file\n`);
  const spareFile = path.join(work, `spare ${M}.txt`);
  fs.writeFileSync(spareFile, `Spare words ${M}\n`);
  const resourceId = crypto.randomUUID();
  const spareId = crypto.randomUUID();
  const halfId = crypto.randomUUID();

  const cases = new Cases();
  const internet = await standInInternet();
  let child;
  let page;
  let fontAskedAt = Infinity;
  const report = { product: 'Brightdesk Workspace', label, program, platform: `${os.type()} ${os.release()} ${os.version?.() || ''} (${process.platform} ${process.arch})`, commit: process.env.GITHUB_SHA || null, startedAt: new Date().toISOString() };
  try {
    // ---------- First launch: offline from the start ----------
    ({ child, page } = await openProduct(program, profile, internet));

    await cases.check('OF-003', 'Make a project page with a note, a checklist and tasks; a Business workspace with a project and a resource; search them', async () => {
      // A new page, from the Workspace home view.
      await pressButton(page, 'workspace-home-new-page');
      await page.type('#workspace-page-title-input', words.project);
      await page.click('Create page');
      await until('the new page to open', () => page.run(`title => window.BrightdeskWorkspaceUI.page()?.title === title && document.getElementById('workspace-add-block').hidden === false`, words.project), 15);

      // A note.
      if (!(await addText(page, words.note))) throw new Error('The note was not added.');

      // A checklist with an item, ticked off.
      await page.click('Add checklist');
      const checklistId = await until('the checklist', () => lastBlock(page, 'checklist'));
      await page.type(`#workspace-block-list [data-block-id="${checklistId}"] .workspace-check-add input`, words.item);
      await page.press('Enter');
      await until('the checklist item', async () => (await kept(page)).includes(words.item), 15);
      // The tick box beside the item, found by its label.
      await until('the tick box', () => page.run(`label => { const box = [...document.querySelectorAll('#workspace-block-list input[type="checkbox"]')].find(item => item.getAttribute('aria-label') === label); if (!box) return false; box.click(); return true; }`, `Mark ${words.item} complete`));
      await until('the item to be ticked off', async () => {
        const block = (await workspaces(page)).flatMap(item => item.pages).flatMap(item => item.blocks).find(item => item.id === checklistId);
        return block?.items.some(item => item.text === words.item && item.checked === true);
      }, 15);

      // Tasks: a progress tracker with a named task, a due date and a state.
      await page.click('Add progress tracker');
      const trackerId = await until('the progress tracker', () => lastBlock(page, 'tracker'));
      const card = `#workspace-block-list [data-block-id="${trackerId}"]`;
      await page.type(`${card} input[aria-label="Name of task 1"]`, words.task);
      await page.press('Tab');
      await page.run(`card => {
        const when = document.querySelector(card + ' input[aria-label="Date of task 1"]');
        when.value = '2027-01-15';
        when.dispatchEvent(new Event('change', { bubbles: true }));
      }`, card);
      await pause(300);
      await page.run(`(card, task) => {
        const pick = document.querySelector(card + ' select[aria-label="Progress of ' + task + '"]');
        pick.value = 'in-progress';
        pick.dispatchEvent(new Event('change', { bubbles: true }));
      }`, card, words.task);
      const task = await until('the task to be kept', async () => {
        const block = (await workspaces(page)).flatMap(item => item.pages).flatMap(item => item.blocks).find(item => item.id === trackerId);
        const row = block?.data?.rows?.find(item => item.text === words.task);
        return row && row.date === '2027-01-15' && row.state === 'in-progress' ? row : false;
      }, 15);

      // Local page search finds the page by its note, its checklist item and its task.
      const byNote = await searchPages(page, words.note);
      const byItem = await searchPages(page, words.item);
      const byTask = await searchPages(page, words.task);
      if (!byNote || !byItem || !byTask) throw new Error(`Page search found ${byNote}, ${byItem}, ${byTask} pages.`);

      // A Business workspace, from the side list's add button.
      await pressButton(page, 'workspace-add');
      await page.run(`name => {
        document.getElementById('workspace-create-name').value = name;
        document.getElementById('workspace-create-type').value = 'business';
        document.getElementById('workspace-create-form').requestSubmit();
      }`, words.business);
      await until('the Business workspace', () => page.run(`name => window.BrightdeskWorkspaceUI.workspace()?.name === name`, words.business), 15);

      // A project with a priority and a due date, through the Projects page's own form; then found by search and filter.
      await pressButton(page, 'workspace-home-button');
      await pressButton(page, 'workspace-home-open-projects');
      await page.run(`title => {
        document.getElementById('business-project-title').value = title;
        document.getElementById('business-project-description').value = 'Made offline';
        document.getElementById('business-project-status-input').value = 'in-progress';
        document.getElementById('business-project-priority-input').value = 'high';
        document.getElementById('business-project-due-date').value = '2027-03-01';
        document.getElementById('business-project-create-form').requestSubmit();
      }`, words.businessProject);
      await until('the project to be kept', async () => (await workspaces(page)).some(item => item.projects?.some(project => project.title === words.businessProject && project.priority === 'high' && project.dueDate === '2027-03-01')), 15);
      const projectsShown = await page.run(`async title => {
        const wait = ms => new Promise(done => setTimeout(done, ms));
        const priority = document.getElementById('business-project-priority-filter');
        priority.value = 'high';
        priority.dispatchEvent(new Event('change', { bubbles: true }));
        const search = document.getElementById('business-project-search');
        search.value = title;
        search.dispatchEvent(new Event('input', { bubbles: true }));
        await wait(400);
        const shows = () => [...document.querySelectorAll('#business-project-list input[type="text"]')].some(box => box.value === title);
        const shown = shows();
        search.value = 'zzqx-no-such-project';
        search.dispatchEvent(new Event('input', { bubbles: true }));
        await wait(400);
        const hidden = !shows();
        search.value = '';
        search.dispatchEvent(new Event('input', { bubbles: true }));
        priority.value = '';
        priority.dispatchEvent(new Event('change', { bubbles: true }));
        return { shown, hidden };
      }`, words.businessProject);
      if (!projectsShown.shown || !projectsShown.hidden) throw new Error(`Project search and filter: ${JSON.stringify(projectsShown)}`);

      // A linked local file. The "Choose file" button opens the system's Open window, which an unattended test cannot
      // answer, so the list entry that window leads to is written here in the store's own format, and the Resources form's
      // own step (createResource) adds it to the workspace.
      fs.mkdirSync(profile, { recursive: true });
      fs.writeFileSync(path.join(profile, REGISTRY), `${JSON.stringify({ [resourceId]: registryRecord(resourceFile), [spareId]: registryRecord(spareFile) }, null, 2)}\n`, { mode: 0o600 });
      await pressButton(page, 'workspace-home-button');
      await pressButton(page, 'workspace-home-open-resources');
      const size = fs.statSync(resourceFile).size;
      const added = await page.run(`(id, title, fileName, size, project) => window.BrightdeskWorkspaceUI.change((api, workspace) => api.createResource(workspace, { id, title, fileName, extension: '.txt', size, modifiedAt: new Date().toISOString(), category: 'Reference', description: 'Linked offline', projectIds: workspace.projects.filter(item => item.title === project).map(item => item.id) }))`, resourceId, words.resource, path.basename(resourceFile), size, words.businessProject);
      if (!added) throw new Error(`The resource was not added: ${await page.run("() => document.getElementById('workspace-status').textContent")}`);
      const resourcesShown = await page.run(`async words => {
        const wait = ms => new Promise(done => setTimeout(done, ms));
        const box = document.getElementById('business-resource-search');
        box.value = words;
        box.dispatchEvent(new Event('input', { bubbles: true }));
        await wait(400);
        const found = document.getElementById('business-resource-count').textContent;
        const listed = [...document.querySelectorAll('#business-resource-list input[type="text"]')].some(item => item.value === words);
        box.value = '';
        box.dispatchEvent(new Event('input', { bubbles: true }));
        return { found, listed };
      }`, words.resource);
      if (!resourcesShown.listed || !/^1 resource/.test(resourcesShown.found)) throw new Error(`Resource search: ${JSON.stringify(resourcesShown)}`);

      await until('everything to be kept on this computer', async () => {
        const text = await kept(page);
        return [words.project, words.note, words.item, words.task, words.business, words.businessProject, words.resource].every(word => text.includes(word));
      }, 15);
      report.task = task;
      return `page "${words.project}" made from the home view with a note, a checklist whose item was ticked off, and a progress tracker task (due ${task.date}, ${task.state}); page search found it by the note (${byNote}), the item (${byItem}) and the task (${byTask}); a Business workspace with a high-priority project (found by search and the priority filter, hidden by another search) and a linked resource found by resource search (${resourcesShown.found}). The file was linked without the system's Open window here; the next case links one through it.`;
    });

    await cases.check('OF-003 resource Open window', "Link a local file to the Business workspace through the Resources page's Choose file button and the system's Open window", async () => {
      const file = path.join(work, `Chosen resource ${M}.txt`);
      fs.writeFileSync(file, `Chosen resource words ${M}\n`);
      const title = `Chosen resource title ${M}`;
      const listedBefore = JSON.parse(fs.readFileSync(path.join(profile, REGISTRY), 'utf8'));
      return withSystemWindows(page, { open: [file] }, async asked => {
        await pressButton(page, 'business-resource-select-file');
        const picked = await until('the chosen file on the Resources form', () => page.run(`name => {
          const text = document.getElementById('business-resource-picked-file').textContent;
          return text.includes(name) && !document.getElementById('business-resource-submit').disabled && text;
        }`, path.basename(file)), 20);
        await page.run(`title => {
          const box = document.getElementById('business-resource-title-input');
          box.value = title;
          box.dispatchEvent(new Event('input', { bubbles: true }));
        }`, title);
        await pressButton(page, 'business-resource-submit');
        await until('the linked file to be kept in the workspace', async () => (await kept(page)).includes(title), 20);
        const windows = await asked();
        const order = windows.map(item => `${item.kind}:${item.answered && path.basename(item.answered)}`).join(', ');
        if (order !== `open:${path.basename(file)}`) throw new Error(`Workspace asked for other windows than expected: ${order}`);
        if (!windows[0].extensions.includes('txt')) throw new Error(`The Open window offered other file types: ${JSON.stringify(windows)}`);
        const listed = JSON.parse(fs.readFileSync(path.join(profile, REGISTRY), 'utf8'));
        const added = Object.entries(listed).filter(([id]) => !(id in listedBefore));
        if (added.length !== 1 || added[0][1].path !== fs.realpathSync.native(file)) throw new Error(`The resource list gained ${JSON.stringify(added)}`);
        return `on the Business workspace's Resources page, Choose file opened the system's Open window (file types offered include ${windows[0].extensions.slice(0, 6).join(', ')}…); the test answered it with "${path.basename(file)}", Workspace showed "${picked}" on the form, Save resource reference kept "${title}" in the workspace, and Workspace's own resource list on this computer gained one entry pointing at that file. The window was answered inside the program's main process, reached with --inspect, because an unattended test cannot click it. Opening the linked file is checked next, in "OF-003 opening a linked file".`;
      });
    });

    await cases.check('OF-003 opening a linked file', "Open a linked file from the Resources page with its Open file button, which hands it to the system's default program", async () => {
      const file = path.join(work, `Chosen resource ${M}.txt`);
      let main;
      try {
        main = await Page.open(page.mainPort, /./, 'node');
      } catch (error) {
        return { notRun: `The program's main process could not be reached with --inspect (${error.message}), so opening the file could not be answered.` };
      }
      const asked = internet.asked.length;
      try {
        await main.run(inMain(answerOpenedFiles));
        const label = `Open ${path.basename(file)}`;
        await until(`the button "${label}"`, () => page.run(`label => {
          const button = [...document.querySelectorAll('button')].find(item => item.getClientRects().length && item.getAttribute('aria-label') === label);
          if (!button) return false;
          button.click();
          return true;
        }`, label), 20);
        const status = await until('Workspace to say the file was opened', () => page.run(`name => {
          const text = document.getElementById('business-resource-status').textContent;
          return text.includes('Opened ' + name) && text;
        }`, path.basename(file)), 20);
        const opened = await main.run('() => globalThis.brightdeskTestOpened.opened');
        if (opened.length !== 1 || fs.realpathSync.native(opened[0]) !== fs.realpathSync.native(file)) throw new Error(`Workspace asked to open ${JSON.stringify(opened)}`);
        if (internet.asked.length !== asked) throw new Error(`Opening the file asked the internet for: ${JSON.stringify(internet.asked.slice(asked))}`);
        return `on the Resources page, the linked file's Open file button ("${label}") asked the system to open exactly "${path.basename(file)}" with its default program, and Workspace showed "${status}", with nothing asked of the internet. The call was answered inside the program's main process, reached with --inspect, so no other program was started on the test computer.`;
      } finally {
        await main.run(inMain(restoreOpenedFiles)).catch(() => {});
        main.close();
      }
    });

    await cases.check('OF-003/OF-011 dictation', 'Dictation with the bundled speech model and no internet', async () => {
      const asked = internet.asked.length;
      await page.run(DICTATE);
      const heard = await until('dictation to answer', () => page.run('() => window.brightdeskAcceptanceDictation'), 120);
      if (!heard.started || !heard.answered) throw new Error(JSON.stringify(heard));
      if (internet.asked.length !== asked) throw new Error(`Dictation asked the internet for: ${JSON.stringify(internet.asked.slice(asked))}`);
      const outcome = heard.words.trim() ? `it produced ${JSON.stringify(heard.words.slice(0, 80))} from synthetic sound, which is not real speech` : 'it produced no words from synthetic sound (expected)';
      return `the bundled speech model started, processed one second of generated sound and stopped without any network request; ${outcome} - speech recognition itself was not verified (the test computers have no microphone).`;
    });

    await cases.check('OF-004', 'Add a local picture through the real file field; make a Workspace backup and read it back locally', async () => {
      await openProjectPage(page, words.project);
      // The file window is answered the way the browser engine lets a test answer it, with a real file on this computer.
      await page.send('Page.enable');
      await page.send('Page.setInterceptFileChooserDialog', { enabled: true });
      const seen = page.events.length;
      await page.click('Add picture');
      const opened = await until('the file window', () => page.events.slice(seen).find(item => item.method === 'Page.fileChooserOpened'), 15);
      await page.send('DOM.setFileInputFiles', { files: [pictureFile], backendNodeId: opened.params.backendNodeId });
      await page.send('Page.setInterceptFileChooserDialog', { enabled: false });
      const picture = await until('the picture on the page', async () => {
        const block = (await workspaces(page)).flatMap(item => item.pages).flatMap(item => item.blocks).find(item => item.type === 'picture' && item.picture?.name === path.basename(pictureFile));
        return block?.picture;
      }, 20);
      const storedBytes = await page.run(`async id => (await window.BrightdeskWorkspaceFiles.read(id))?.size || 0`, picture.id);
      if (storedBytes !== fs.statSync(pictureFile).size) throw new Error(`The picture kept on this computer has ${storedBytes} bytes, not ${fs.statSync(pictureFile).size}.`);
      const shown = await until('the picture to be drawn', () => page.run(`() => [...document.querySelectorAll('#workspace-block-list .workspace-picture img')].some(image => image.complete && image.naturalWidth > 0)`), 15);
      // The backup a customer saves (Home > Back up), made and read back by Workspace's own code. Saving it to a file and
      // opening it again use the system's Save and Open windows, so the file itself is not written here.
      const backup = await page.run(`async marker => {
        const all = JSON.parse(window.BrightdeskWorkspaceUI.read());
        const text = window.BrightdeskWorkspaceBackup.createWorkspaceBackup(await window.BrightdeskWorkspacePictures.withData(all));
        const back = window.BrightdeskWorkspaceBackup.parseWorkspaceBackup(text);
        const again = JSON.stringify(back);
        return { bytes: text.length, workspaces: (back.workspaces || back).length, hasWords: again.includes(marker), hasPicture: /data:image\\/png;base64,/.test(text) };
      }`, M);
      if (!backup.hasWords || !backup.hasPicture) throw new Error(`The backup lost something: ${JSON.stringify(backup)}`);
      return `the picture file was given through the real file field, kept on this computer (${storedBytes} bytes) and drawn on the page (${shown}); a Workspace backup of ${backup.bytes} characters was made with the picture inside and read back with every workspace (${backup.workspaces}) and the marker words. Saving and opening the backup file are in "OF-004 Save and Open windows".`;
    });

    await cases.check('OF-004 Save and Open windows', "Save a Workspace backup file through Home > Back up and the system's Save window", async () => {
      fs.mkdirSync(backupFolder, { recursive: true });
      return withSystemWindows(page, { save: [backupFile] }, async asked => {
        await pressButton(page, 'workspace-home-button');
        await pressButton(page, 'workspace-home-backup-button');
        const status = await until('the backup to be saved', () => page.run("() => { const text = document.getElementById('workspace-home-backup-status').textContent; return /^Backup (saved|could not)/.test(text) && text; }"), 60);
        if (!status.startsWith('Backup saved')) throw new Error(`Workspace said: ${status}`);
        const windows = await asked();
        const order = windows.map(item => `${item.kind}:${item.answered && path.basename(item.answered)}`).join(', ');
        if (order !== `save:${path.basename(backupFile)}`) throw new Error(`Workspace asked for other windows than expected: ${order}`);
        if (!windows[0].extensions.includes('bdworkspace')) throw new Error(`The Save window offered other file types: ${JSON.stringify(windows)}`);
        const left = fs.readdirSync(backupFolder).filter(name => name.endsWith('.tmp'));
        if (left.length) throw new Error(`The backup writer left temporary files behind: ${left.join(', ')}`);
        const { parseWorkspaceBackup } = require('../src/workspace-backup');
        const text = fs.readFileSync(backupFile, 'utf8');
        const read = parseWorkspaceBackup(text);
        const all = JSON.stringify(read.workspaces);
        if (![words.project, words.note, words.item, words.business, words.businessProject].every(word => all.includes(word)) || !/data:image\/png;base64,/.test(text))
          throw new Error(`The saved backup lost something: ${all.slice(0, 300)}`);
        backupSaved = { workspaces: read.workspaces.length, bytes: Buffer.byteLength(text) };
        await openProjectPage(page, words.project);
        return `Home > Back up opened the system's Save window (suggested "${windows[0].defaultPath}", file type: ${windows[0].extensions.join(', ')}); answered with "${path.basename(backupFile)}" in a folder of its own, Workspace said "${status}" and wrote a backup file of ${backupSaved.bytes} bytes with all ${backupSaved.workspaces} workspaces, their pages, projects and the picture, and no temporary file left behind. Workspace's own reader read it back. The window was answered inside the program's main process, reached with --inspect, because an unattended test cannot click it.`;
      });
    });

    // Workspace has no command that opens an Office file as it is; a Word file comes in as a template that becomes a page.
    await cases.check('OF-004 Word template import', "Import a Word file through File > New > Import a template and the system's Open window, then make a page from it", async () => {
      const { Document, Packer, Paragraph, HeadingLevel } = require('docx');
      const file = path.join(work, `Meeting template ${M}.docx`);
      const document = new Document({ sections: [{ children: [
        new Paragraph({ text: words.templateHeading, heading: HeadingLevel.HEADING_1 }),
        new Paragraph({ text: words.templateLine })
      ] }] });
      fs.writeFileSync(file, await Packer.toBuffer(document));
      const before = await page.run('() => window.brightdesk.templates.list()');
      try {
        return await withSystemWindows(page, { open: [file] }, async asked => {
          await page.click('File');
          await until('the New page', () => page.run(`() => {
            const button = document.querySelector('button[data-page="new"]');
            if (!button) return false;
            button.click();
            return button.getAttribute('aria-current') === 'page';
          }`), 15);
          await page.click('Import a template\u2026');
          const windows = await until("the system's Open window", async () => { const list = await asked(); return list.length && list; }, 20);
          const listed = await until('the imported template', async () => (await page.run('() => window.brightdesk.templates.list()')).find(item => !before.some(old => old.id === item.id)), 30);
          const status = await until('the import message', () => page.run("() => document.querySelector('.bd-tpl-own [role=\"status\"]')?.textContent || ''"), 10);
          if (!/Template imported/.test(status)) throw new Error(`The File page said "${status}".`);
          const order = windows.map(item => `${item.kind}:${item.answered && path.basename(item.answered)}`).join(', ');
          if (order !== `open:${path.basename(file)}`) throw new Error(`Workspace asked for other windows than expected: ${order}`);
          if (!windows[0].extensions.includes('docx')) throw new Error(`The Open window offered other file types: ${JSON.stringify(windows)}`);
          await until('the template card', () => page.run(`id => {
            const card = document.querySelector('[data-own-template="' + id + '"]');
            if (!card) return false;
            card.click();
            return true;
          }`, listed.id), 15);
          await until('the Create button', () => page.run(`() => {
            const button = document.querySelector('dialog.bd-tpl-look .bd-tpl-go');
            if (!button || button.disabled) return false;
            button.click();
            return true;
          }`), 15);
          const made = await until('a page made from the Word template', async () => {
            const all = await workspaces(page);
            return all.flatMap(item => item.pages).find(item => JSON.stringify(item.blocks || []).includes(words.templateLine) && JSON.stringify(item.blocks || []).includes(words.templateHeading));
          }, 20);
          return `in the installed program, File > New > Import a template\u2026 opened the system's Open window ("${windows[0].title}", file types: ${windows[0].extensions.join(', ')}); the test answered it with "${path.basename(file)}", made here with a Word writer, and Workspace's own import checks kept it as "${listed.name}" and said "${status}". Its card's Create button then made the page "${made.title}" with ${made.blocks.length} blocks holding the Word file's heading and paragraph. Workspace has no command that opens an Office file as it is; Word files come in this way. The window was answered inside the program's main process, reached with --inspect, because an unattended test cannot click it.`;
        });
      } finally {
        await page.press('Escape').catch(() => {});
      }
    });

    await pause(8000);
    page.close();
    await cutPower(child);

    // ---------- Interruption at the resource list's write boundary, made on purpose while Workspace is closed ----------
    const leftOver = interruptRegistry(profile, halfId, registryRecord(resourceFile));

    // ---------- Second launch: offline, same customer ----------
    ({ child, page } = await openProduct(program, profile, internet));

    await cases.check('OF-002/OF-003 reopen', 'Everything is there after a sudden stop and a restart', async () => {
      const text = await until('the earlier work', async () => {
        const value = await kept(page);
        return [words.project, words.note, words.item, words.task, words.business, words.businessProject, words.resource, path.basename(pictureFile)].every(word => value.includes(word)) && value;
      }, 20);
      const all = JSON.parse(text);
      const block = all.flatMap(item => item.pages).flatMap(item => item.blocks).find(item => item.type === 'checklist' && item.items.some(entry => entry.text === words.item));
      if (!block.items.find(entry => entry.text === words.item).checked) throw new Error('The ticked item came back unticked.');
      const picture = all.flatMap(item => item.pages).flatMap(item => item.blocks).find(item => item.type === 'picture')?.picture;
      const bytes = await page.run(`async id => (await window.BrightdeskWorkspaceFiles.read(id))?.size || 0`, picture?.id);
      if (!bytes) throw new Error('The picture was not kept through the restart.');
      await pressButton(page, 'workspace-home-button');
      const found = await searchPages(page, words.note).catch(() => 0);
      return `every workspace, page, note, ticked item, task, project, resource and the picture (${bytes} bytes) were kept (${text.length} characters stored); page search found the note (${found} page)`;
    });

    await cases.check('OF-005', 'A resource list stopped half way through being written is ignored; the last complete one is used and written again whole', async () => {
      const half = await page.run('id => window.brightdesk.removeWorkspaceResource(id)', halfId);
      if (half.removed !== false) throw new Error(`A file named only in the half-written list was found: ${JSON.stringify(half)}`);
      const spare = await page.run('id => window.brightdesk.removeWorkspaceResource(id)', spareId);
      if (spare.removed !== true) throw new Error(`The complete list was not read: ${JSON.stringify(spare)}`);
      const list = JSON.parse(fs.readFileSync(path.join(profile, REGISTRY), 'utf8'));
      if (!list[resourceId] || list[spareId] || list[halfId]) throw new Error(`The list written again: ${JSON.stringify(Object.keys(list))}`);
      if (!fs.existsSync(leftOver)) throw new Error('The half-written list was taken in place of the complete one.');
      if (!(await kept(page)).includes(words.resource)) throw new Error('The resource left the workspace.');
      return 'the half-written list (".tmp", as the writer leaves it when stopped before its rename) was not used: a file named only there was not found, a file in the last complete list was found and taken off, and the list was written again whole with the linked resource still in it. The workspaces themselves live in Chromium local storage, whose own journal cannot be stopped at a chosen byte from outside; the sudden stop after saving is covered by the reopen case.';
    });

    await cases.check('OF-011', 'Bundled fonts and language packs work offline; a language that is not provided only affects itself', async () => {
      const fonts = await page.run(`async () => {
        const library = await window.brightdeskFonts.call('getLibrary');
        const families = library.value?.families || [];
        const bundled = families.filter(item => item.distribution === 'bundled' && item.status === 'ready');
        const first = bundled.find(item => item.files?.length);
        const face = first && (await window.brightdeskFonts.call('loadFace', first.id, first.files[0].face.id));
        const bytes = face?.value?.byteLength ?? face?.value?.length ?? 0;
        return { bundled: bundled.length, family: first?.family, bytes, error: library.error?.message || face?.error?.message };
      }`);
      if (!fonts.bundled || !fonts.bytes) throw new Error(`Bundled fonts: ${JSON.stringify(fonts)}`);
      const languages = await page.run(`async () => {
        const packs = await window.brightdesk.listLanguagePacks();
        const code = (packs.available || []).map(pack => pack.code).find(item => !/^en/i.test(item));
        const installed = code ? await window.brightdesk.installLanguagePack(code) : null;
        const proofing = code ? await window.brightdesk.setProofingLanguage(code) : null;
        let missing;
        try { await window.brightdesk.installLanguagePack('zz-ZZ'); missing = 'accepted'; } catch (error) { missing = error.message; }
        return { offered: (packs.available || []).length, code, installed, proofing, missing };
      }`);
      if (!languages.installed?.ok) throw new Error(`Language pack: ${JSON.stringify(languages)}`);
      if (languages.missing === 'accepted') throw new Error('A language that is not provided was accepted.');
      if (!(await kept(page)).includes(words.note)) throw new Error('The work changed.');
      return `${fonts.bundled} bundled font families, ${fonts.family} read (${fonts.bytes} bytes); language pack ${languages.code} of ${languages.offered} installed and chosen for proofing (${JSON.stringify(languages.proofing)}); a language that is not provided gave only its own message ("${languages.missing.slice(0, 120)}")`;
    });

    await cases.check('OF-011 spelling', 'A wrong word in a text box gets corrections offline', async () => {
      const set = await page.run("() => window.brightdesk.setProofingLanguage('en-AU')");
      await page.run(`() => {
        const box = document.createElement('textarea');
        box.id = 'spelling-box';
        box.style.cssText = 'position:fixed;left:200px;top:300px;width:600px;height:60px;z-index:2147483647;font:30px sans-serif;padding:0;border:0';
        (document.querySelector('dialog[open]') || document.body).append(box);
      }`);
      let choices = [];
      // The checker of Windows starts with the first word, so type again until it answers.
      for (let i = 0; i < 12 && choices.length < 4; i += 1) {
        await page.run("() => { const box = document.getElementById('spelling-box'); document.querySelector('.bd-spelling-menu')?.hidePopover(); box.value = ''; box.focus(); }");
        for (const key of 'recieved here ') {
          await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key, text: key });
          await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key });
        }
        await new Promise(done => setTimeout(done, 1000));
        for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: 240, y: 318, button: 'right', clickCount: 1 });
        await new Promise(done => setTimeout(done, 500));
        choices = await page.run("() => [...document.querySelectorAll('.bd-spelling-menu button')].map(button => button.textContent)");
      }
      await page.run("() => { document.querySelector('.bd-spelling-menu')?.hidePopover(); document.getElementById('spelling-box').remove(); }");
      if (!choices.includes('received')) throw new Error(`Spelling: ${JSON.stringify({ set, choices })}`);
      return `"recieved" was found wrong and "received" was offered (${set.code || 'the checker of macOS'})`;
    });

    // The rest happens on the project page, as a customer at work.
    await openProjectPage(page, words.project);

    await cases.check('OF-007', 'The update check and a font download fail cleanly offline while work goes on and saves', async () => {
      fontAskedAt = Math.min(fontAskedAt, internet.asked.length);
      const outcome = await page.run(`async words => {
        const settle = promise => Promise.race([Promise.resolve(promise).then(value => ({ settled: true, value }), error => ({ settled: true, error: String(error?.message || error) })), new Promise(done => setTimeout(() => done({ settled: false }), 30000))]);
        const library = (await window.brightdeskFonts.call('getLibrary')).value;
        const wanted = library.families.find(item => item.status === 'download-required');
        const download = wanted ? settle(window.brightdeskFonts.call('download', wanted.id)) : Promise.resolve({ settled: true, value: 'none to download' });
        const update = settle(window.brightdesk.checkForUpdates());
        document.getElementById('workspace-block-type').value = 'paragraph';
        const content = document.getElementById('workspace-block-content');
        content.value = words;
        content.dispatchEvent(new Event('input', { bubbles: true }));
        document.getElementById('workspace-add-block').requestSubmit();
        const [fontResult, updateResult] = await Promise.all([download, update]);
        const after = wanted && (await window.brightdeskFonts.call('getLibrary')).value.families.find(item => item.id === wanted.id);
        return { font: wanted?.family, fontId: wanted?.id, fontResult, statusAfter: after?.status, updateResult };
      }`, words.typedWhileFailing);
      if (!outcome.fontResult.settled || !outcome.updateResult.settled) throw new Error(`An optional action did not finish: ${JSON.stringify(outcome)}`);
      if (outcome.fontId && (!outcome.fontResult.value?.error || outcome.statusAfter !== 'download-required')) throw new Error(`The font download claimed to work offline or left something behind: ${JSON.stringify(outcome)}`);
      await until('the words typed meanwhile to be kept', async () => (await kept(page)).includes(words.typedWhileFailing), 15);
      report.fontTried = outcome.fontId;
      return `font "${outcome.font}" download ended with "${String(outcome.fontResult.value?.error?.message || '').slice(0, 120)}" and stayed not downloaded; update check answered ${JSON.stringify(outcome.updateResult.value || outcome.updateResult.error).slice(0, 160)}; a block added meanwhile was saved`;
    });

    await cases.check('OF-008', 'After reconnecting, without a restart, the optional action works again and nothing is repeated by itself', async () => {
      internet.connected = true;
      const before = internet.asked.length;
      await pause(10000);
      const unasked = internet.asked.slice(before).filter(target => !UPDATE_HOSTS.test(target));
      if (unasked.length) throw new Error(`Requests nobody asked for after reconnecting: ${JSON.stringify(unasked)}`);
      await page.run("() => window.brightdeskFonts.call('refreshCatalogue')");
      if (!internet.reached.includes(FONT_HOST)) throw new Error('Asking for new fonts did not reach the catalogue after reconnecting.');
      const text = await kept(page);
      if (![words.note, words.typedWhileFailing, words.resource].every(word => text.includes(word))) throw new Error('The work changed after reconnecting.');
      return 'nothing was asked for in the 10 seconds after reconnecting (the failed font download was not repeated); asking for new fonts reached the catalogue again; the work was unchanged';
    });
    internet.connected = false;
    page.close();
    await cutPower(child);

    // ---------- Another customer's Workspace: the saved backup restored through the system's Open window ----------
    await cases.check('OF-004 restore through the Open window', "Restore the saved backup on another customer's Workspace through Home > Restore a backup and the system's Open window", async () => {
      if (!backupSaved) return { notRun: 'No backup file was saved in "OF-004 Save and Open windows", so there was nothing to restore.' };
      ({ child, page } = await openProduct(program, otherProfile, internet));
      try {
        const before = (await workspaces(page)).length;
        const outcome = await withSystemWindows(page, { open: [backupFile] }, async asked => {
          await page.run('() => { window.confirm = () => true; }');
          await pressButton(page, 'workspace-home-button');
          await pressButton(page, 'workspace-home-restore-button');
          const status = await until('the backup to be restored', () => page.run("() => { const text = document.getElementById('workspace-home-backup-status').textContent; return /^(Restored|Backup could not|Restore cancelled)/.test(text) && text; }"), 60);
          if (!status.startsWith('Restored')) throw new Error(`Workspace said: ${status}`);
          const windows = await asked();
          const order = windows.map(item => `${item.kind}:${item.answered && path.basename(item.answered)}`).join(', ');
          if (order !== `open:${path.basename(backupFile)}`) throw new Error(`Workspace asked for other windows than expected: ${order}`);
          if (!windows[0].extensions.includes('bdworkspace')) throw new Error(`The Open window offered other file types: ${JSON.stringify(windows)}`);
          const after = await until('the restored workspaces to be kept', async () => {
            const all = await workspaces(page);
            const text = JSON.stringify(all);
            return all.length === before + backupSaved.workspaces && [words.project, words.note, words.item, words.business, words.businessProject].every(word => text.includes(word)) && all;
          }, 20);
          const picture = after.flatMap(item => item.pages).flatMap(item => item.blocks).find(item => item.type === 'picture' && item.picture?.name === path.basename(pictureFile))?.picture;
          const bytes = picture ? await page.run(`async id => (await window.BrightdeskWorkspaceFiles.read(id))?.size || 0`, picture.id) : 0;
          if (bytes !== fs.statSync(pictureFile).size) throw new Error(`The restored picture has ${bytes} bytes, not ${fs.statSync(pictureFile).size}.`);
          return `on another customer's Workspace (${before} workspace${before === 1 ? '' : 's'} of its own), Home > Restore a backup opened the system's Open window (file type: ${windows[0].extensions.join(', ')}); answered with the saved "${path.basename(backupFile)}", Workspace said "${status}", kept its own ${before} workspaces and added the ${backupSaved.workspaces} from the backup with their pages, projects and the picture (${bytes} bytes, kept on this computer). The window was answered inside the program's main process, reached with --inspect.`;
        });
        return outcome;
      } finally {
        page.close();
        await cutPower(child);
        page = null;
        child = null;
      }
    });

    // ---------- Earlier storage format: a fresh customer whose Business workspace is in the format before page kinds ----------
    await cases.check('OF-012', 'A Business workspace kept in the earlier format is moved to the current one offline', async () => {
      ({ child, page } = await openProduct(program, legacyProfile, internet));
      await page.run(`(key, value) => localStorage.setItem(key, value)`, STORE, JSON.stringify(legacyWorkspaces(words)));
      await pause(4000);
      page.close();
      await cutPower(child);
      ({ child, page } = await openProduct(program, legacyProfile, internet));
      const moved = await until('the earlier workspace in the current format', async () => {
        const all = await workspaces(page);
        const business = all.find(item => item.name === words.legacyWorkspace);
        if (!business) return false;
        const kinds = business.pages.map(item => item.kind || '');
        return kinds.includes('business-projects') && kinds.includes('business-overview') && kinds.includes('business-resources') ? { pages: business.pages.map(item => item.title), projects: business.projects.map(item => item.title), resources: Array.isArray(business.resources) } : false;
      }, 20);
      if (!moved.projects.includes(words.legacyProject) || !moved.resources) throw new Error(JSON.stringify(moved));
      if (!(await kept(page)).includes(words.legacy)) throw new Error('The earlier page words were lost.');
      await pressButton(page, 'workspace-home-open-projects');
      const listed = await until('the earlier project on the Projects page', () => listShows(page, 'business-project-list', words.legacyProject), 15);
      page.close();
      await cutPower(child);
      return `the earlier Business workspace was moved offline: its pages got their kinds, a Resources page was added (${JSON.stringify(moved.pages)}), its project was kept and shown on the Projects page (${listed}), and it was saved in the current format. A move stopped half way was not tested: the move happens in memory and is written by the save right after loading.`;
    });
    page = null;
    child = null;

    // ---------- What went out ----------
    await cases.check('OF-010', 'No customer words, file names or folders were sent; only allowed places were asked for', async () => {
      const leaks = findWords(internet.carried, [M, profile, work]);
      if (leaks.length) throw new Error(`Customer words in requests: ${JSON.stringify(leaks)}`);
      const places = [...new Set(internet.asked)];
      const outside = places.filter(target => target !== FONT_HOST && !UPDATE_HOSTS.test(target));
      if (outside.length) throw new Error(`Places outside the allowlist: ${JSON.stringify(outside)}`);
      const earlyFont = internet.asked.slice(0, fontAskedAt).filter(target => target === FONT_HOST);
      if (earlyFont.length) throw new Error('The font catalogue was asked before the customer asked for a font.');
      return `${internet.carried.length} requests were inspected (start lines, headers and the start of each secure connection; the stand-in hangs up there, so nothing more could be sent); none carried the marker ${M}, the picture or resource file names, or the customer folders. Places asked for: ${places.join(', ') || 'none'}`;
    });

    report.notRun = [
      { id: 'OF-003 dictation words', reason: 'The test computers have no microphone, so speech recognition of real speech was not verified; only the bundled model starting, processing generated sound and stopping offline was.' },
      { id: 'OF-007 language-resource download', reason: 'Brightdesk Workspace offers no online language-resource download; its language packs are bundled.' },
      { id: 'OF-012 interrupted migration', reason: 'The move to the current format is done in memory and written by the save right after loading; there is no separate migration write to interrupt.' }
    ];
  } catch (error) {
    const view = page ? await page.describe().catch(() => 'window gone') : 'no window';
    cases.record('run', 'Fail', `${error.message}\nWindow: ${view}\nProgram said: ${child?.said.slice(-1500)}`);
  } finally {
    page?.close();
    if (child) await cutPower(child);
    internet.close();
    fs.rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }

  report.finishedAt = new Date().toISOString();
  report.cases = cases.results;
  report.addresses = [...new Set(internet.asked)];
  if (reportFile) {
    fs.mkdirSync(path.dirname(path.resolve(reportFile)), { recursive: true });
    fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
  }
  const failed = cases.failed();
  if (failed.length) throw new Error(`${failed.length} offline acceptance case(s) failed on ${label}: ${failed.map(item => item.id).join(', ')}`);
  const open = cases.results.filter(item => item.result !== 'Pass').map(item => `${item.id} (${item.result})`);
  console.log(`No offline acceptance case failed on ${label} (${report.platform}).${open.length ? ` Not passed and recorded as such: ${open.join(', ')}.` : ''}`);
}

module.exports = { answerOpenedFiles, restoreOpenedFiles, answerSystemWindows, findWords, openProduct, makePicture, registryRecord, interruptRegistry, legacyWorkspaces, restoreSystemWindows, REGISTRY, STORE };

if (require.main === module)
  main().then(
    () => process.exit(0),
    error => {
      console.error(error.message);
      process.exit(1);
    }
  );
