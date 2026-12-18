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
test('workspace backup IPC handlers validate the main-window sender',()=>{
 for(const name of ['workspace-backup:save','workspace-backup:open'])assert.match(handler(name),/if\s*\(!senderIsMain\(event\)\)/);
});
test('renderer can save and select a backup without receiving any absolute file path',()=>{
 assert.match(preload,/saveWorkspaceBackup:\s*\(content\)\s*=>\s*ipcRenderer\.invoke\('workspace-backup:save',\s*content\)/);
 assert.match(preload,/openWorkspaceBackup:\s*\(\)\s*=>\s*ipcRenderer\.invoke\('workspace-backup:open'\)/);
 assert.match(handler('workspace-backup:save'),/workspaceBackup\.parseBackup\(content\)/);
 assert.match(handler('workspace-backup:open'),/workspaceBackup\.parseBackup\(content\)/);
 assert.doesNotMatch(handler('workspace-backup:open'),/return\s+filePath/);
 assert.doesNotMatch(preload,/workspace-backup-registry|absolutePath/);
});
test('backup save uses a native .bdworkspace save dialog and bounded local write',()=>{
 const save=handler('workspace-backup:save');
 assert.match(save,/dialog\.showSaveDialog/);
 assert.match(save,/bdworkspace/);
 assert.match(save,/MAX_WORKSPACE_BACKUP_BYTES/);
 assert.match(save,/fs\.writeFile\(temporaryPath/);
 assert.match(save,/flag:\s*'wx'/);
 assert.match(save,/fs\.rename\(temporaryPath,\s*filePath\)/);
 assert.match(save,/fs\.rm\(temporaryPath,\s*\{\s*force:\s*true\s*\}\)/);
});
test('backup open accepts only the Brightdesk backup format with a size limit',()=>{
 const open=handler('workspace-backup:open');
 assert.match(open,/dialog\.showOpenDialog/);
 assert.match(open,/stat\.size\s*>\s*MAX_WORKSPACE_BACKUP_BYTES/);
 assert.match(open,/fs\.readFile/);
});
