'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const backup = require('../src/workspace-backup');

function businessWorkspace() {
  return {
    id: 'workspace-1', name: 'Studio', type: 'business', description: 'Local business records',
    pages: [{ id: 'page-1', title: 'Projects', kind: 'business-projects', template: 'project-brief', fontFamily: 'Inter', createdAt: '2026-12-18T00:00:00.000Z', updatedAt: '2026-12-18T00:00:00.000Z', blocks: [{ id: 'block-1', type: 'checklist', content: '', items: [{ id: 'item-1', text: 'Send the proposal', checked: true }] }] }],
    projects: [{ id: 'project-1', title: 'Website refresh', description: 'New site', status: 'in-progress', priority: 'high', dueDate: '2027-02-15', createdAt: '', updatedAt: '' }],
    clients: [{ id: 'client-1', name: 'Northstar', contactName: 'Alex', email: 'alex@example.com', phone: '0400000000', notes: 'Preferred contact by email', projectIds: ['project-1'], createdAt: '', updatedAt: '' }],
    meetings: [{ id: 'meeting-1', kind: 'meeting', title: 'Kick-off', date: '2027-01-10', attendees: 'Alex', agenda: 'Scope', notes: 'Good meeting', decision: 'Proceed', actions: 'Send plan', createdAt: '', updatedAt: '' }],
    operations: [{ id: 'operation-1', kind: 'procedure', status: 'active', title: 'Client onboarding', category: 'Operations', owner: 'Owner', summary: 'Welcome new clients', steps: '1. Call', reviewDate: '2027-06-01', createdAt: '', updatedAt: '' }],
    goals: [{ id: 'goal-1', title: 'Grow repeat business', description: 'Improve retention', category: 'Growth', status: 'at-risk', progress: 35, targetDate: '2027-12-31', successMeasure: '20%', createdAt: '', updatedAt: '' }],
    resources: [{ id: '11111111-1111-4111-8111-111111111111', title: 'Contract', fileName: 'contract.docx', extension: '.docx', size: 1400, modifiedAt: '', category: 'Legal', description: 'Signed agreement', projectIds: ['project-1'], createdAt: '', updatedAt: '' }],
    absolutePath: '/private/home/client-contract.docx'
  };
}

test('creates a versioned Workspace backup containing Personal and Business records', () => {
  const personal = { id: 'personal-1', name: 'Home', type: 'personal', description: '', pages: [{ id: 'p', title: 'Notes', blocks: [] }] };
  const text = backup.createWorkspaceBackup([personal, businessWorkspace()], { createdAt: '2026-12-18T03:00:00.000Z' });
  const parsed = backup.parseWorkspaceBackup(text);
  assert.equal(parsed.format, 'brightdesk-workspace-backup');
  assert.equal(parsed.version, 1);
  assert.equal(parsed.workspaces.length, 2);
  assert.equal(parsed.workspaces[1].projects[0].title, 'Website refresh');
  assert.equal(parsed.workspaces[1].pages[0].template, 'project-brief');
  assert.equal(parsed.workspaces[1].clients[0].projectIds[0], 'project-1');
});

test('backup includes only approved metadata and never exports local file paths', () => {
  const source = businessWorkspace();
  source.resources[0].absolutePath = '/Users/someone/private/contract.docx';
  source.clients[0].filePath = '/Users/someone/private/client.csv';
  source.pages[0].blocks[0].localPath = '/Users/someone/private/note.txt';
  const exported = backup.createWorkspaceBackup([source]);
  assert.doesNotMatch(exported, /absolutePath|filePath|localPath|\/Users\/someone|private\/client/);
  const parsed = backup.parseWorkspaceBackup(exported);
  assert.equal(parsed.workspaces[0].resources[0].id, '11111111-1111-4111-8111-111111111111');
});

test('rejects corrupt, unrelated and unsupported-version backup files', () => {
  assert.throws(() => backup.parseWorkspaceBackup('{bad'), /valid Brightdesk Workspace backup/i);
  assert.throws(() => backup.parseWorkspaceBackup(JSON.stringify({ format: 'other', version: 1, createdAt: '2026-12-18', workspaces: [] })), /not a Brightdesk/i);
  assert.throws(() => backup.parseWorkspaceBackup(JSON.stringify({ format: backup.FORMAT, version: 99, createdAt: '2026-12-18', workspaces: [] })), /version is not supported/i);
});

test('rejects missing workspaces, invalid references and oversized backup files', () => {
  assert.throws(() => backup.createWorkspaceBackup([]), /between 1 and 500/);
  const invalid = businessWorkspace();
  invalid.clients[0].projectIds = ['missing-project'];
  assert.throws(() => backup.createWorkspaceBackup([invalid]), /invalid project link/i);
  assert.throws(() => backup.parseWorkspaceBackup('x'.repeat(backup.MAX_BACKUP_BYTES + 1)), /200 MB limit/i);
});

test('restores as additional copies without overwriting data and remaps linked record identifiers', () => {
  const current = [businessWorkspace()];
  const source = businessWorkspace();
  const result = backup.restoreAsCopies(current, [source]);
  assert.equal(result.length, 2);
  assert.equal(result[0].id, 'workspace-1');
  const restored = result[1];
  assert.notEqual(restored.id, source.id);
  assert.equal(restored.name, 'Studio (Restored)');
  assert.notEqual(restored.projects[0].id, source.projects[0].id);
  assert.equal(restored.clients[0].projectIds[0], restored.projects[0].id);
  assert.equal(restored.resources[0].projectIds[0], restored.projects[0].id);
  assert.equal(restored.resources[0].id, source.resources[0].id);
  assert.notEqual(restored.pages[0].blocks[0].items[0].id, source.pages[0].blocks[0].items[0].id);
});

test('gives repeated restore copies unique names', () => {
  const existing = [businessWorkspace()];
  const once = backup.restoreAsCopies(existing, [businessWorkspace()]);
  const twice = backup.restoreAsCopies(once, [businessWorkspace()]);
  assert.deepEqual(twice.map(workspace => workspace.name), ['Studio', 'Studio (Restored)', 'Studio (Restored) 2']);
});

test('rejects unsupported page template identifiers in a backup',()=>{
 const source=businessWorkspace();source.pages[0].template='remote-template';
 assert.throws(()=>backup.createWorkspaceBackup([source]),/unsupported template/i);
});
