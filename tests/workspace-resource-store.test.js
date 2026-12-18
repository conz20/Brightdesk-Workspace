'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {WorkspaceResourceStore,MAX_RESOURCE_BYTES,ALLOWED_RESOURCE_EXTENSIONS}=require('../src/workspace-resource-store');

async function temporaryDirectory(t){
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'brightdesk-workspace-resources-'));
 t.after(()=>fs.rm(directory,{recursive:true,force:true}));
 return directory;
}

test('registers a selected local document and returns only opaque metadata',async t=>{
 const directory=await temporaryDirectory(t),file=path.join(directory,'business-plan.docx');
 await fs.writeFile(file,'local document');
 const store=new WorkspaceResourceStore(path.join(directory,'app-data'));
 const resource=await store.registerFile(file);
 assert.equal(resource.name,'business-plan.docx');
 assert.equal(resource.extension,'.docx');
 assert.equal(resource.size,14);
 assert.match(resource.id,/^[0-9a-f-]{36}$/i);
 assert.equal(Object.hasOwn(resource,'path'),false);
 assert.equal(Object.hasOwn(resource,'absolutePath'),false);
 assert.equal(await store.resolvePath(resource.id),await fs.realpath(file));
});

test('persists resource identifiers across application restarts',async t=>{
 const directory=await temporaryDirectory(t),file=path.join(directory,'quote.pdf'),appData=path.join(directory,'app-data');
 await fs.writeFile(file,'%PDF local reference');
 const first=new WorkspaceResourceStore(appData),record=await first.registerFile(file);
 const second=new WorkspaceResourceStore(appData);
 assert.equal(await second.resolvePath(record.id),await fs.realpath(file));
 assert.equal((await second.getMetadata(record.id)).name,'quote.pdf');
});

test('rejects folders, unsupported file types and oversized resources',async t=>{
 const directory=await temporaryDirectory(t),store=new WorkspaceResourceStore(path.join(directory,'app-data'));
 const folder=path.join(directory,'folder');await fs.mkdir(folder);
 const bad=path.join(directory,'script.exe');await fs.writeFile(bad,'not supported');
 const large=path.join(directory,'large.pdf');const handle=await fs.open(large,'w');await handle.truncate(MAX_RESOURCE_BYTES+1);await handle.close();
 await assert.rejects(store.registerFile(folder),/file, not a folder/i);
 await assert.rejects(store.registerFile(bad),/file type/i);
 await assert.rejects(store.registerFile(large),/100 MB or smaller/i);
});

test('removing a resource reference never deletes the user source file',async t=>{
 const directory=await temporaryDirectory(t),file=path.join(directory,'procedure.md');
 await fs.writeFile(file,'Do the work safely.');
 const store=new WorkspaceResourceStore(path.join(directory,'app-data')),record=await store.registerFile(file);
 assert.equal(await store.remove(record.id),true);
 assert.equal(await store.remove(record.id),false);
 await assert.rejects(store.resolvePath(record.id),/no longer linked/i);
 assert.equal(await fs.readFile(file,'utf8'),'Do the work safely.');
});

test('rejects stale and malformed resource identifiers',async t=>{
 const directory=await temporaryDirectory(t),file=path.join(directory,'guide.txt');
 await fs.writeFile(file,'guide');
 const store=new WorkspaceResourceStore(path.join(directory,'app-data'));
 await assert.rejects(store.resolvePath('../guide.txt'),/reference is invalid/i);
 const resource=await store.registerFile(file);await fs.rm(file);
 await assert.rejects(store.resolvePath(resource.id),/moved or deleted/i);
});

test('keeps the local resource registry private on disk where filesystem permissions support it',async t=>{
 const directory=await temporaryDirectory(t),file=path.join(directory,'policy.docx'),appData=path.join(directory,'app-data');
 await fs.writeFile(file,'policy');const store=new WorkspaceResourceStore(appData);
 await store.registerFile(file);
 const registryPath=path.join(appData,'workspace-resource-registry.json');
 const stat=await fs.stat(registryPath);
 if(process.platform!=='win32')assert.equal(stat.mode&0o777,0o600);
 const registry=JSON.parse(await fs.readFile(registryPath,'utf8'));
 assert.equal(Object.values(registry)[0].path,await fs.realpath(file));
 assert.equal(ALLOWED_RESOURCE_EXTENSIONS.includes('.pdf'),true);
});

test('does not overwrite a damaged local registry silently',async t=>{
 const directory=await temporaryDirectory(t),file=path.join(directory,'manual.txt'),appData=path.join(directory,'app-data');
 await fs.mkdir(appData);await fs.writeFile(path.join(appData,'workspace-resource-registry.json'),'{broken');
 await fs.writeFile(file,'manual');
 const store=new WorkspaceResourceStore(appData);
 await assert.rejects(store.registerFile(file),/registry could not be read safely/i);
 assert.equal(await fs.readFile(path.join(appData,'workspace-resource-registry.json'),'utf8'),'{broken');
});
