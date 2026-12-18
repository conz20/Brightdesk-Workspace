'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const main=fs.readFileSync(path.join(root,'src','main.js'),'utf8');
const preload=fs.readFileSync(path.join(root,'src','preload.js'),'utf8');

function handler(name){
 const marker="ipcMain.handle('"+name+"'";
 const start=main.indexOf(marker);
 assert.notEqual(start,-1,'missing IPC handler '+name);
 const end=main.indexOf('\n});',start);
 assert.notEqual(end,-1,'unterminated IPC handler '+name);
 return main.slice(start,end+4);
}

test('Workspace backup IPC handlers validate the main-window sender',()=>{
 for(const name of ['workspace-backup:save','workspace-backup:open'])assert.match(handler(name),/if\s*\(!senderIsMain\(event\)\)/);
});

test('backup save uses a versioned sanitized payload and a native save dialog',()=>{
 const save=handler('workspace-backup:save');
 assert.match(main,/require\('\.\/workspace-backup'\)/);
 assert.match(save,/workspaceBackup\.createWorkspaceBackup\(payload\?\.workspaces\)/);
 assert.match(save,/dialog\.showSaveDialog/);
 assert.match(save,/fs\\.writeFile\\(temporaryPath/);
 assert.match(save,/flag:\\s*'wx'/);
 assert.match(save,/fs\\.rename\\(temporaryPath,\\s*filePath\\)/);
 assert.match(save,/fs\\.rm\\(temporaryPath,\\s*\\{\\s*force:\\s*true\\s*\\}\\)/);
 assert.match(save,/mode:\s*0o600/);
 assert.match(save,/fs\.rename\(temporaryPath,\s*filePath\)/);
 assert.match(save,/\.bdworkspace/);
});

test('backup restore validates file size and parses the backup before returning it',()=>{
 const open=handler('workspace-backup:open');
 assert.match(open,/dialog\.showOpenDialog/);
 assert.match(open,/workspaceBackup\.MAX_BACKUP_BYTES/);
 assert.match(open,/workspaceBackup\.parseWorkspaceBackup\(contents\)/);
 assert.doesNotMatch(open,/return\s+filePath/);
});

test('preload exposes backup operations without exposing local file paths',()=>{
 assert.match(preload,/saveWorkspaceBackup:\s*\(workspaces\)\s*=>\s*ipcRenderer\.invoke\('workspace-backup:save'/);
 assert.match(preload,/openWorkspaceBackup:\s*\(\)\s*=>\s*ipcRenderer\.invoke\('workspace-backup:open'/);
 assert.doesNotMatch(preload,/workspace-resource-registry|absolutePath/);
});
