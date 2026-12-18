// Installs, opens, upgrades and uninstalls the built Brightdesk Workspace on this computer, like a person would.
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const P = process.platform;
const wait = ms => new Promise(r => setTimeout(r, ms));
let bad = 0;
const ok = (name, good, extra = '') => { if (!good) bad++; console.log(`${good ? 'ok  ' : 'FAIL'} ${name}${good ? '' : `  ${extra}`}`); return good; };
const run = (cmd, args, opt = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opt });
const attempt = (cmd, args, opt) => { try { return run(cmd, args, opt); } catch (e) { return `ERROR ${e.message}\n${e.stdout || ''}${e.stderr || ''}`; } };
const walk = dir => fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }).map(f => path.join(dir, f)) : [];
const find = (dir, ext) => walk(dir).find(f => f.endsWith(ext) && fs.statSync(f).isFile());
const ps = script => attempt('powershell', ['-NoProfile', '-Command', script]).trim();

for (const f of walk('new').filter(f => /\.(exe|dmg|pkg|zip|AppImage|deb)$/.test(f) && fs.statSync(f).isFile())) {
  console.log(`file ${path.basename(f)} ${(fs.statSync(f).size / 1e6).toFixed(1)} MB sha256 ${createHash('sha256').update(fs.readFileSync(f)).digest('hex')}`);
}

const userData = () => {
  const base = P === 'win32' ? process.env.APPDATA : P === 'darwin' ? path.join(os.homedir(), 'Library/Application Support') : path.join(os.homedir(), '.config');
  return fs.readdirSync(base).filter(n => /workspace/i.test(n) && /brightdesk/i.test(n)).map(n => path.join(base, n));
};
const winEntry = () => { const j = ps(`Get-ItemProperty HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*,HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\* -ErrorAction SilentlyContinue | Where-Object DisplayName -like '*Brightdesk*' | Select-Object DisplayName,DisplayVersion,Publisher,InstallLocation,QuietUninstallString,UninstallString,DisplayIcon | ConvertTo-Json`); try { const v = JSON.parse(j); return Array.isArray(v) ? v[0] : v; } catch { return null; } };

const system = {
  win32: {
    install: dir => attempt(find(dir, '.exe'), ['/S'], { timeout: 300000 }),
    program: () => { const e = winEntry(); const dir = e?.InstallLocation || path.dirname((e?.UninstallString || '').replaceAll('"', '').split(' /')[0]); return dir && fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.exe') && !/uninstall/i.test(f)).map(f => path.join(dir, f))[0] : null; },
    details: exe => {
      const e = winEntry(); console.log('entry', JSON.stringify(e));
      ok('version 0.1.0 in the Windows app list', e?.DisplayVersion === '0.1.0');
      const info = ps(`(Get-Item '${exe}').VersionInfo | Select-Object ProductName,FileVersion,CompanyName,FileDescription | ConvertTo-Json`); console.log('exe', info.replace(/\s+/g, ' '));
      const links = ps(`Get-ChildItem "$env:USERPROFILE\\Desktop","$env:PUBLIC\\Desktop","$env:APPDATA\\Microsoft\\Windows\\Start Menu","$env:ProgramData\\Microsoft\\Windows\\Start Menu" -Recurse -Filter *Brightdesk*.lnk -ErrorAction SilentlyContinue | ForEach-Object FullName`); console.log('shortcuts', links.replace(/\r?\n/g, ' | '));
      ok('Start menu shortcut', /Start Menu/.test(links)); ok('desktop shortcut', /Desktop/.test(links));
      console.log('signature', ps(`(Get-AuthenticodeSignature '${exe}').Status`));
    },
    uninstall: () => { const e = winEntry(); const u = /"([^"]+)"/.exec(e.QuietUninstallString || e.UninstallString)?.[1]; return attempt(u, ['/S']); },
    gone: exe => !fs.existsSync(exe) && !winEntry()
  },
  darwin: {
    install: dir => attempt('sudo', ['installer', '-pkg', find(dir, '.pkg'), '-target', '/'], { timeout: 300000 }),
    app: () => fs.readdirSync('/Applications').filter(n => /^Brightdesk.*\.app$/.test(n)).map(n => `/Applications/${n}`)[0],
    program: () => { const a = system.app(); return a ? path.join(a, 'Contents/MacOS', fs.readdirSync(path.join(a, 'Contents/MacOS'))[0]) : null; },
    details: exe => {
      const a = system.app();
      console.log('app', a, attempt('plutil', ['-p', `${a}/Contents/Info.plist`]).split('\n').filter(l => /CFBundle(Name|Identifier|ShortVersionString|IconFile)"|LSMinimum/.test(l)).join(' ').replace(/\s+/g, ' '));
      ok('version 0.1.0', attempt('defaults', ['read', `${a}/Contents/Info`, 'CFBundleShortVersionString']).trim() === '0.1.0');
      ok('works on Intel and Apple Macs', /x86_64/.test(run('lipo', ['-archs', exe])) && /arm64/.test(run('lipo', ['-archs', exe])));
      console.log('signature', attempt('codesign', ['-dv', a]).replace(/\s+/g, ' ').slice(0, 400));
      const dmg = attempt('hdiutil', ['attach', '-nobrowse', '-readonly', find('new', '.dmg')], { input: 'Y\n', stdio: ['pipe', 'pipe', 'pipe'] }); const at = /(\/Volumes\/.+)$/m.exec(dmg)?.[1];
      ok('DMG opens and holds the app and the Applications link', at && fs.readdirSync(at).some(n => n.endsWith('.app')) && fs.readdirSync(at).includes('Applications'), dmg.slice(-300)); if (at) attempt('hdiutil', ['detach', at]);
      attempt('ditto', ['-xk', find('new', '.zip'), 'zipcheck']); ok('ZIP holds the app', fs.existsSync('zipcheck') && fs.readdirSync('zipcheck').some(n => n.endsWith('.app')));
    },
    uninstall: () => attempt('sudo', ['rm', '-rf', system.app()]), gone: exe => !fs.existsSync(exe)
  },
  linux: {
    install: dir => attempt('sudo', ['apt-get', 'install', '-y', '--allow-downgrades', '--reinstall', path.resolve(find(dir, '.deb'))], { timeout: 300000 }),
    name: () => attempt('dpkg-query', ['-W', '-f', '${db:Status-Status} ${Package}\n']).split('\n').filter(n => /^installed brightdesk/.test(n)).map(n => n.split(' ')[1])[0],
    program: () => { const n = system.name(); if (!n) return null; const d = run('dpkg', ['-L', n]).split('\n').find(f => f.endsWith('.desktop')); return d ? (m => m[1] || m[2])(/^Exec=(?:"([^"]+)"|(\S+))/m.exec(fs.readFileSync(d, "utf8"))) : null; },
    details: () => {
      const n = system.name(), files = run('dpkg', ['-L', n]).split('\n');
      const d = files.find(f => f.endsWith('.desktop')); console.log('menu entry', fs.readFileSync(d, 'utf8').replace(/\n/g, ' | '));
      ok('version 0.1.0', run('dpkg-query', ['-W', '-f', '${Version}', n]) === '0.1.0');
      ok('own icon installed', files.some(f => /icons\/.+\.(png|svg)$/.test(f)));
      const image = find('new', '.AppImage'); fs.chmodSync(image, 0o755); attempt(path.resolve(image), ['--appimage-extract'], { timeout: 120000 }); ok('AppImage holds the program', fs.existsSync('squashfs-root/AppRun'));
    },
    uninstall: () => attempt('sudo', ['apt-get', 'remove', '-y', system.name()]), gone: exe => !fs.existsSync(exe) && !system.name()
  }
}[P];

async function open(exe, script) {
  const child = spawn(exe, ['--remote-debugging-port=9333', ...(P === 'linux' ? ['--no-sandbox'] : [])], { stdio: ['ignore', 'pipe', 'pipe'] });
  let output = ''; for (const s of [child.stdout, child.stderr]) s.on('data', d => { output += d; });
  let exited = null; child.on('exit', (code, signal) => { exited = `${code}/${signal}`; });
  const target = async match => { for (let i = 0; i < 60; i++) { try { const t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page' && match.test(x.url)); if (t) return t; } catch { /* not open yet */ } if (exited) break; await wait(1000); } return null; };
  const evaluate = (t, expression) => new Promise((resolve, reject) => { const ws = new WebSocket(t.webSocketDebuggerUrl); ws.onerror = () => reject(new Error('no connection')); ws.onopen = () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true, userGesture: true } })); ws.onmessage = m => { const r = JSON.parse(m.data).result; ws.close(); r?.exceptionDetails ? reject(new Error(JSON.stringify(r.exceptionDetails).slice(0, 400))) : resolve(r?.result?.value); }; });
  try {
    let t = await target(/terms\.html|index\.html/);
    if (!t) return { error: `did not open, exit ${exited}: ${output.slice(-600)}` };
    let terms = false;
    if (/terms/.test(t.url)) { terms = true; await wait(1500); await evaluate(t, `document.querySelectorAll('input[type=checkbox]').forEach(b=>{if(!b.checked)b.click()});document.querySelector('button:not(#decline)').click()`).catch(() => {}); t = await target(/index\.html/); }
    if (!t) return { error: `no main window after the terms, exit ${exited}: ${output.slice(-600)}` };
    for (let i = 0; i < 40 && !(await evaluate(t, `!!localStorage.getItem("brightdesk-workspaces-v1")`).catch(() => false)); i++) await wait(1000);
    await wait(2500); const value = await evaluate(t, script); await wait(2500);
    const second = spawn(exe, P === 'linux' ? ['--no-sandbox'] : [], { stdio: 'ignore' }); const stopped = await Promise.race([new Promise(r => second.on('exit', () => r(true))), wait(15000).then(() => false)]); if (!stopped) second.kill();
    const errors = /(Uncaught|Error:)[^\n]*/.exec(output)?.[0];
    return { value, terms, stopped, errors };
  } finally {
    if (P === 'win32') attempt('taskkill', ['/PID', String(child.pid), '/T']); else child.kill('SIGTERM');
    for (let i = 0; i < 15 && !exited; i++) await wait(1000);
    if (!exited) { if (P === 'win32') attempt('taskkill', ['/PID', String(child.pid), '/T', '/F']); else child.kill('SIGKILL'); await wait(2000); }
  }
}
const make = title => `(async()=>{document.getElementById('workspace-add-page').click();document.getElementById('workspace-page-title-input').value='${title}';document.getElementById('workspace-page-form').requestSubmit();await new Promise(r=>setTimeout(r,500));return (await window.brightdesk.getVersion?.())+' '+localStorage.getItem('brightdesk-workspaces-v1')})()`;

console.log(`== ${P} ${os.release()} ${os.arch()}`);
if (P === 'darwin') {
  console.log('other copies on this computer:', walk('old').concat(walk('new')).filter(p => /Brightdesk[^/]*\.app$/.test(p)).join(' | '));
  system.install('new');
  for (const id of run('pkgutil', ['--pkgs']).split('\n').filter(x => /brightdesk/i.test(x))) console.log(attempt('pkgutil', ['--pkg-info', id]).replace(/\n/g, ' | '));
  ok('the installer puts the app in Applications when another copy exists', !!system.app());
  for (const p of ['old', 'new']) for (const a of walk(p).filter(x => /Brightdesk[^/]*\.app$/.test(x))) attempt('sudo', ['rm', '-rf', a]);
  if (system.app()) attempt('sudo', ['rm', '-rf', system.app()]);
  for (const id of run('pkgutil', ['--pkgs']).split('\n').filter(x => /brightdesk/i.test(x))) attempt('sudo', ['pkgutil', '--forget', id]);
}
// An older build first, then the new one over it.
console.log(system.install('old').slice(-300)); let exe = system.program();
ok('older build installs', !!exe);
let r = exe ? await open(exe, make2()) : { error: 'nothing installed' };
function make2() { return `(async()=>{const k='brightdesk-workspaces-v1',w=JSON.parse(localStorage.getItem(k));w[0].name='Kept from before';localStorage.setItem(k,JSON.stringify(w));return localStorage.getItem(k)})()`; }
ok('older build opens', !r.error && /Kept from before/.test(r.value), r.error || r.value); ok('asks for the terms the first time', r.terms === true);
console.log(system.install('new').slice(-300)); exe = system.program();
if (ok('new build installs over it', !!exe)) {
  console.log('program', exe); system.details(exe);
  const resources = P === 'darwin' ? path.join(exe, '../../Resources') : path.join(path.dirname(P === 'linux' ? fs.realpathSync(exe) : exe), 'resources');
  const legal = walk(path.dirname(resources)).filter(f => /licen[cs]e|notice|terms/i.test(path.basename(f))).map(f => path.relative(path.dirname(resources), f)); console.log('legal files', legal.slice(0, 14).join(' | ')); const packed = path.join(resources, 'app.asar');
  const size = fs.existsSync(packed) ? fs.readFileSync(packed).readUInt32LE(12) : 0;
  const header = size ? fs.readFileSync(packed).subarray(16, 16 + size).toString('utf8') : '';
  const inside = ['THIRD_PARTY_NOTICES.md', 'GPL-2.0.txt', 'LGPL-2.1.txt', 'inter-OFL.txt', 'terms.html'].filter(n => header.includes('"' + n + '"')); console.log('inside the program', inside.join(' | '), '| LICENSE', /"LICENSE[^"]*"/.exec(header)?.[0]);
  ok('licence files are included', legal.some(x => /electron/i.test(x)) || inside.length === 5, inside.join()); ok('all licence texts are inside the program', inside.length === 5, inside.join());
  r = await open(exe, make('Made after the upgrade'));
  ok('new build opens by itself', !r.error, r.error); ok('work from before the upgrade is still there', /Kept from before/.test(r.value || ''), String(r.value).slice(0, 200)); ok('a page can be made', /Made after the upgrade/.test(r.value || ''));
  ok('terms are not asked again', r.terms === false); ok('a second start only shows the open window', r.stopped === true); if (r.errors) console.log('program output:', r.errors);
  r = await open(exe, `localStorage.getItem('brightdesk-workspaces-v1')`); ok('the page is still there after closing', /Made after the upgrade/.test(r.value || ''), r.error || String(r.value).slice(0, 200));
  const data = userData(); console.log('data folder', data.join(' | '));
  console.log(system.uninstall().slice(-200)); for (let i = 0; i < 30 && !system.gone(exe); i++) await wait(1000);
  ok('uninstall removes the program', system.gone(exe)); ok('uninstall keeps the work', data.length > 0 && data.every(d => walk(d).some(f => /leveldb/.test(f))));
  system.install('new'); exe = system.program(); r = exe ? await open(exe, `localStorage.getItem('brightdesk-workspaces-v1')`) : { error: 'not installed' };
  ok('installing again finds the work', /Made after the upgrade/.test(r.value || ''), r.error);
}
console.log(`FAILURES ${bad}`); process.exit(bad ? 1 : 0);
