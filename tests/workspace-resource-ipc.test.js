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
test('local resource IPC handlers validate the main window sender',()=>{
 for(const name of ['workspace-resource:choose','workspace-resource:open','workspace-resource:remove'])assert.match(handler(name),/if\s*\(!senderIsMain\(event\)\)/);
});
test('renderer can select, open and remove only opaque local resource identifiers',()=>{
 assert.match(preload,/chooseWorkspaceResource:\s*\(\)\s*=>\s*ipcRenderer\.invoke\('workspace-resource:choose'\)/);
 assert.match(preload,/openWorkspaceResource:\s*\(resourceId\)\s*=>\s*ipcRenderer\.invoke\('workspace-resource:open',\s*resourceId\)/);
 assert.match(preload,/removeWorkspaceResource:\s*\(resourceId\)\s*=>\s*ipcRenderer\.invoke\('workspace-resource:remove',\s*resourceId\)/);
 assert.match(handler('workspace-resource:choose'),/workspaceResourceStore\.registerFile\(result\.filePaths\[0\]\)/);
 assert.match(handler('workspace-resource:open'),/workspaceResourceStore\.resolvePath\(resourceId\)/);
 assert.doesNotMatch(preload,/filePath|absolutePath|workspace-resource-registry\.json/);
});
test('resource paths are resolved in the main process and opened with the operating system',()=>{
 const open=handler('workspace-resource:open');
 assert.match(open,/shell\.openPath\(filePath\)/);
 assert.doesNotMatch(open,/return\s+filePath/);
 assert.match(main,/new WorkspaceResourceStore\(app\.getPath\('userData'\)\)/);
});
