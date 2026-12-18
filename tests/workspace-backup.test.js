'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const workspace=require('../src/workspace-service');
const backup=require('../src/workspace-backup');
const fixed={now:new Date('2026-12-18T02:00:00.000Z')};
const fileId='123e4567-e89b-42d3-a456-426614174000';

function businessWorkspace(){
 let w=workspace.createWorkspace({name:'Northstar Studio',type:'business'},fixed);
 w=workspace.createProject(w,{title:'Website refresh',description:'Refresh the company website.',status:'in-progress',priority:'high',dueDate:'2027-02-10'},{id:'project-1',...fixed});
 w=workspace.createClient(w,{name:'Northstar Pty Ltd',contactName:'Alex Example',email:'alex@example.com',phone:'0400000000',notes:'Preferred contact by email.',projectIds:['project-1']},{id:'client-1',...fixed});
 w=workspace.createMeeting(w,{kind:'meeting',title:'Kick-off',date:'2027-01-12',attendees:'Alex Example',agenda:'Scope and milestones.',notes:'Agree first milestone.',actions:'Send project brief.'},{id:'meeting-1',...fixed});
 w=workspace.createOperation(w,{kind:'procedure',status:'active',title:'Client onboarding',category:'Operations',owner:'Office manager',summary:'Standard onboarding.',steps:'1. Confirm scope. 2. Record contacts.',reviewDate:'2027-06-01'},{id:'operation-1',...fixed});
 w=workspace.createGoal(w,{title:'Improve delivery',description:'Improve delivery predictability.',category:'Operations',status:'in-progress',progress:35,targetDate:'2027-09-30',successMeasure:'90% on-time delivery'},{id:'goal-1',...fixed});
 w=workspace.createResource(w,{id:fileId,title:'Project brief',fileName:'project-brief.docx',extension:'.docx',size:1024,modifiedAt:'2026-12-17T10:00:00.000Z',category:'Project',description:'Original client brief.',projectIds:['project-1']},{...fixed});
 return w;
}

test('creates a versioned Personal and Business backup without private absolute file paths',()=>{
 const personal=workspace.createWorkspace({name:'Personal plans'},fixed);
 const business=businessWorkspace();
 business.privateFilePath='/Users/example/private/never-export.txt';
 business.resources[0].absolutePath='C:\\Users\\example\\client\\project-brief.docx';
 const created=backup.createBackup([personal,business],fixed);
 assert.equal(created.format,'brightdesk-workspace-backup');
 assert.equal(created.schemaVersion,1);
 assert.equal(created.product,'Brightdesk Workspace');
 assert.equal(created.resourceFilesIncluded,false);
 assert.equal(created.workspaces.length,2);
 assert.equal(created.workspaces[0].type,'personal');
 assert.equal(created.workspaces[1].type,'business');
 const encoded=JSON.stringify(created);
 assert.doesNotMatch(encoded,/Users[\\/]example|private\/never-export|absolutePath|privateFilePath/);
 assert.equal(created.workspaces[1].resources[0].id,fileId);
});

test('round-trips all Business records and preserves relationships and file-reference metadata',()=>{
 const original=businessWorkspace();
 original.pages[0].template='project-brief';
 const parsed=backup.parseBackup(JSON.stringify(backup.createBackup([original],fixed)));
 const restored=parsed.workspaces[0];
 assert.equal(restored.projects[0].title,'Website refresh');
 assert.deepEqual(restored.clients[0].projectIds,['project-1']);
 assert.equal(restored.meetings[0].title,'Kick-off');
 assert.equal(restored.operations[0].title,'Client onboarding');
 assert.equal(restored.goals[0].successMeasure,'90% on-time delivery');
 assert.equal(restored.resources[0].fileName,'project-brief.docx');
 assert.equal(restored.pages[0].template,'project-brief');
 assert.deepEqual(restored.resources[0].projectIds,['project-1']);
 assert.equal(Object.hasOwn(restored.resources[0],'absolutePath'),false);
});

test('treats legacy workspaces without a type as Personal and retains their pages',()=>{
 const legacy=workspace.createWorkspace({name:'Older workspace'},fixed);
 delete legacy.type;
 const pages=structuredClone(legacy.pages);
 const parsed=backup.parseBackup(backup.createBackup([legacy],fixed));
 assert.equal(parsed.workspaces[0].type,'personal');
 assert.deepEqual(parsed.workspaces[0].pages,pages);
});

test('rejects invalid JSON, the wrong product and unsupported backup versions',()=>{
 assert.throws(()=>backup.parseBackup('{not json'),/valid JSON/i);
 const base=backup.createBackup([workspace.createWorkspace({name:'Work'},fixed)],fixed);
 assert.throws(()=>backup.parseBackup({...base,product:'Other product'}),/Brightdesk Workspace/i);
 assert.throws(()=>backup.parseBackup({...base,schemaVersion:999}),/version/i);
});

test('rejects malformed workspace records instead of silently dropping data',()=>{
 const base=backup.createBackup([workspace.createWorkspace({name:'Work'},fixed)],fixed);
 const corrupted=structuredClone(base);
 corrupted.workspaces[0].pages=[];
 assert.throws(()=>backup.parseBackup(corrupted),/workspace|page/i);
});

test('adds restored workspaces without overwriting current work and remaps colliding workspace IDs',()=>{
 const existing=workspace.createWorkspace({name:'Current work'},{id:'same-id',...fixed});
 const fromBackup=workspace.createWorkspace({name:'Restored work'},{id:'same-id',...fixed});
 const merged=backup.mergeBackupWorkspaces([existing],[fromBackup]);
 assert.equal(merged.length,2);
 assert.equal(merged[0].name,'Current work');
 assert.equal(merged[0].id,'same-id');
 assert.equal(merged[1].name,'Restored work');
 assert.notEqual(merged[1].id,'same-id');
 assert.equal(merged[1].pages[0].title,'Getting started');
});

test('rejects oversized backup files before parsing',()=>{
 const tooLarge=' '.repeat(backup.MAX_WORKSPACE_BACKUP_BYTES+1);
 assert.throws(()=>backup.parseBackup(tooLarge),/too large/i);
});

test('rejects an unsupported page template in a backup rather than silently discarding it',()=>{
 const base=backup.createBackup([businessWorkspace()],fixed);
 base.workspaces[0].pages[0].template='remote-template';
 assert.throws(()=>backup.parseBackup(base),/unsupported page template/i);
});
