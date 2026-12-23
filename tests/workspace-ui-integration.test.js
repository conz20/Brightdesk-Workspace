'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const app=fs.readFileSync(path.join(root,'src','app.js'),'utf8');
const html=fs.readFileSync(path.join(root,'src','index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'src','styles.css'),'utf8');
const editor=fs.readFileSync(path.join(root,'src','workspace-editor.js'),'utf8');
const preload=fs.readFileSync(path.join(root,'src','preload.js'),'utf8');
test('Workspace has its own page, workspace and block interface',()=>{assert.match(html,/id="workspace-app-wrap"/);assert.match(html,/id="workspace-list"/);assert.match(html,/id="workspace-page-list"/);assert.match(html,/id="workspace-block-list"/);assert.ok(html.indexOf('src="workspace-service.js"')<html.indexOf('src="app.js"'));assert.ok(html.indexOf('src="workspace-editor.js"')<html.indexOf('src="app.js"'));});
test('Workspace is connected to the app shell and available in the integrated catalogue',()=>{assert.match(app,/loop: \{ title: 'My workspace' \}/);assert.match(app,/loop: \{ title: 'Brightdesk Workspace'/);assert.match(app,/window\.BrightdeskWorkspaceUI\.render\(\)/);const catalog=require('../src/app-catalog');assert.equal(catalog.find(item=>item.id==='loop').availability,'available');});
test('Workspace supports multiple workspaces, pages, content blocks and checklists',()=>{for(const id of ['workspace-add','workspace-add-page','workspace-rename-page','workspace-delete-page','workspace-rename','workspace-delete','workspace-add-block','workspace-page-search'])assert.ok(html.includes('id="'+id+'"'),id);for(const method of ['createWorkspace','addPage','renamePage','addBlock','addChecklistItem','toggleChecklistItem','moveBlock','deleteBlock'])assert.ok(editor.includes(method),method);assert.match(editor,/brightdesk-workspaces-v1/);});
test('Workspace page typography is saved per page and applied to the page editor',()=>{assert.ok(html.includes('id="workspace-page-font"'));assert.ok(html.indexOf('workspace-typography.js')<html.indexOf('workspace-editor.js'));assert.ok(editor.includes('workspaceTypography.setPageFontFamily('));assert.ok(editor.includes('BrightdeskDocumentText.paint('));});
test('Large Workspace page searches use the bounded native Rust path and keep the JavaScript fallback',()=>{assert.ok(editor.includes('window.brightdesk.getNativeEngineInfo()'));assert.ok(editor.includes('window.brightdesk.searchTextMatchesPacked(query.trim(),packedCandidates)'));
assert.ok(preload.includes('native:search-text-matches-packed'));
assert.ok(editor.includes('candidateTexts.join(separator)'));assert.ok(editor.includes('nativePageSearchCache'));assert.ok(editor.includes('api().searchPages(w,search,nativePageSearchCache.pageIds)'));assert.ok(editor.includes('Searching local pages'));assert.ok(editor.includes('Array.from(query).some(character=>character.charCodeAt(0)>127)'));assert.ok(editor.includes('w.pages.length<100'));});
test('Workspace has accessible status and responsive dedicated styling',()=>{assert.match(html,/aria-label="Brightdesk Workspace"/);assert.match(html,/aria-live="polite"/);assert.match(css,/\.workspace-app\{/);assert.match(css,/@media\(max-width:760px\)\{\.workspace-app/);});
test('Workspace exposes Personal and Business contexts with an empty-state path',()=>{for(const id of ['workspace-context-personal','workspace-context-business','workspace-empty-state','workspace-empty-create','workspace-create-type'])assert.ok(html.includes('id="'+id+'"'),id);assert.ok(editor.includes('api().migrateWorkspaces(data)'));assert.ok(editor.includes("setContext('business')"));assert.match(css,/\.workspace-context-switcher/);assert.match(css,/\.workspace-app\[hidden\]/);});
test('Business workspaces are created with local business starter pages',()=>{const service=require('../src/workspace-service');const business=service.createWorkspace({name:'Business',type:'business'});assert.equal(business.type,'business');assert.ok(business.pages.some(page=>page.title==='Clients and contacts'));assert.ok(business.pages.some(page=>page.title==='Projects'));});

test('Business Projects page has a local searchable project register and accessible project fields',()=>{for(const id of ['business-projects-panel','business-project-create-form','business-project-title','business-project-description','business-project-status-input','business-project-priority-input','business-project-due-date','business-project-search','business-project-list','business-project-status'])assert.ok(html.includes('id="'+id+'"'),id);assert.ok(editor.includes("api().createProject("));assert.ok(editor.includes("api().updateProject("));assert.ok(editor.includes("api().deleteProject("));assert.ok(editor.includes("p.kind==='business-projects'"));assert.match(css,/\.business-project-card/);});

test('Business Clients page exposes a local searchable contact directory and project links',()=>{for(const id of ['business-clients-panel','business-client-create-form','business-client-name-input','business-client-contact-input','business-client-email-input','business-client-phone-input','business-client-notes-input','business-client-projects-input','business-client-search','business-client-list','business-client-status'])assert.ok(html.includes('id="'+id+'"'),id);assert.ok(editor.includes("api().createClient("));assert.ok(editor.includes("api().updateClient("));assert.ok(editor.includes("api().deleteClient("));assert.ok(editor.includes("p.kind==='business-clients'"));assert.match(css,/\.business-client-card/);});

test('Business Meetings page supports local meetings, decisions, search and follow-up fields',()=>{for(const id of ['business-meetings-panel','business-meeting-create-form','business-meeting-kind-input','business-meeting-title-input','business-meeting-date-input','business-meeting-attendees-input','business-meeting-agenda-input','business-meeting-notes-input','business-meeting-decision-input','business-meeting-actions-input','business-meeting-search','business-meeting-list','business-meeting-status'])assert.ok(html.includes('id="'+id+'"'),id);assert.ok(editor.includes("api().createMeeting("));assert.ok(editor.includes("api().updateMeeting("));assert.ok(editor.includes("api().deleteMeeting("));assert.ok(editor.includes("p.kind==='business-meetings'"));assert.ok(css.includes('.business-meeting-card'));assert.ok(css.includes('.workspace-block-list[hidden]'));assert.ok(css.includes('.workspace-add-block[hidden]'));});

test('Business Overview shows live local project, client and meeting summaries with navigation shortcuts',()=>{for(const id of ['business-overview-panel','business-overview-project-count','business-overview-client-count','business-overview-meeting-count','business-overview-project-list','business-overview-meeting-list','business-overview-open-projects','business-overview-open-clients','business-overview-open-meetings'])assert.ok(html.includes('id="'+id+'"'),id);assert.ok(editor.includes("p.kind==='business-overview'"));assert.ok(editor.includes("api().searchProjects(w)"));assert.ok(editor.includes("api().searchClients(w)"));assert.ok(editor.includes("api().searchMeetings(w)"));assert.match(css,/\.business-overview-metric/);});

test('Business Operations page supports local procedures, policies and searchable review metadata',()=>{for(const id of ['business-operations-panel','business-operation-create-form','business-operation-kind-input','business-operation-status-input','business-operation-title-input','business-operation-category-input','business-operation-owner-input','business-operation-review-date-input','business-operation-summary-input','business-operation-steps-input','business-operation-search','business-operation-list','business-operation-status'])assert.ok(html.includes('id="'+id+'"'),id);assert.ok(editor.includes("api().createOperation("));assert.ok(editor.includes("api().updateOperation("));assert.ok(editor.includes("api().deleteOperation("));assert.ok(editor.includes("p.kind==='business-operations'"));assert.ok(css.includes('.business-operation-card'));});

test('Business Goals page supports measurable local goals and progress tracking',()=>{for(const id of ['business-goals-panel','business-goal-create-form','business-goal-title-input','business-goal-category-input','business-goal-status-input','business-goal-target-date-input','business-goal-progress-input','business-goal-description-input','business-goal-success-input','business-goal-search','business-goal-list','business-goal-status'])assert.ok(html.includes('id="'+id+'"'),id);assert.ok(editor.includes("api().createGoal("));assert.ok(editor.includes("api().updateGoal("));assert.ok(editor.includes("api().deleteGoal("));assert.ok(editor.includes("p.kind==='business-goals'"));assert.ok(css.includes('.business-goal-card'));});
test('Business Overview includes a goals summary and shortcut',()=>{assert.ok(html.includes('id="business-overview-goal-count"'));assert.ok(html.includes('id="business-overview-open-goals"'));assert.ok(editor.includes("api().searchGoals(w)"));assert.ok(editor.includes("openBusinessPage('business-goals')"));});
test('Business Overview summary cards reflow across desktop and compact layouts',()=>{assert.ok(css.includes('grid-template-columns:repeat(4,minmax(0,1fr))'));assert.ok(css.includes('@media(max-width:900px){.business-overview-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}'));assert.ok(css.includes('@media(max-width:560px){.business-overview-metrics{grid-template-columns:1fr}}'));});

test('Workspace opens to an accessible Home dashboard with recent pages and context-aware summaries',()=>{for(const id of ['workspace-home-button','workspace-home-panel','workspace-home-metrics','workspace-home-recent-pages','workspace-home-workspaces','workspace-home-new-page','workspace-home-new-workspace'])assert.ok(html.includes('id="'+id+'"'),id);assert.ok(editor.includes('function renderWorkspaceHome(selectedWorkspace,visibleWorkspaces)'));assert.ok(editor.includes('homeView=true'));assert.ok(editor.includes("homeButton.setAttribute('aria-current','page')"));assert.match(css,/\.workspace-home-panel\[hidden\]/);});
test('Business Home provides direct shortcuts to the Business Overview and project register',()=>{for(const id of ['workspace-home-open-overview','workspace-home-open-projects'])assert.ok(html.includes('id="'+id+'"'),id);assert.ok(editor.includes("openBusinessPage('business-overview')"));assert.ok(editor.includes("openBusinessPage('business-projects')"));});

test('Business Overview surfaces overdue projects, due reviews and at-risk goals with direct navigation',()=>{for(const id of ['business-overview-attention-count','business-overview-attention-list','business-overview-attention-empty'])assert.ok(html.includes('id="'+id+'"'),id);assert.ok(editor.includes("item.status==='review'"));assert.ok(editor.includes("goal.status==='at-risk'"));assert.ok(editor.includes("project.dueDate<today"));assert.ok(editor.includes("openBusinessPage(record.kind)"));assert.match(css,/\.business-overview-attention-row/);});
test('Business search includes important project, review and goal dates',()=>{const service=require('../src/workspace-service');const business=service.createWorkspace({name:'Business',type:'business'});const project=service.createProject(business,{title:'Deadline lookup',dueDate:'2027-01-12'});assert.equal(service.searchProjects(project,'2027-01-12').length,1);});

test('Business Resources UI uses opaque references and never handles absolute file paths',()=>{for(const id of ['business-resources-panel','business-resource-create-form','business-resource-select-file','business-resource-picked-file','business-resource-clear-file','business-resource-title-input','business-resource-category-input','business-resource-description-input','business-resource-projects-input','business-resource-search','business-resource-list','business-resource-status'])assert.ok(html.includes('id="'+id+'"'),id);assert.ok(editor.includes("api().createResource("));assert.ok(editor.includes("api().updateResource("));assert.ok(editor.includes("api().deleteResource("));assert.ok(editor.includes("p.kind==='business-resources'"));assert.ok(editor.includes("window.brightdesk.openWorkspaceResource(resource.id)"));assert.ok(editor.includes("window.brightdesk.chooseWorkspaceResource()"));assert.doesNotMatch(editor,/absolutePath|workspace-resource-registry\\.json/);assert.ok(css.includes('.business-resources-panel[hidden]'));});

test('adding a Workspace page does not run resource cleanup reserved for workspace deletion',()=>{
 const addStart=editor.indexOf("$('workspace-add-page').addEventListener");
 const addEnd=editor.indexOf("$('workspace-rename-page')",addStart);
 const deleteStart=editor.indexOf("$('workspace-delete').addEventListener");
 const deleteEnd=editor.indexOf("function setupPageFontSelector",deleteStart);
 assert.ok(addStart>=0&&addEnd>addStart);
 assert.ok(deleteStart>=0&&deleteEnd>deleteStart);
 assert.doesNotMatch(editor.slice(addStart,addEnd),/removedResourceIds|removeWorkspaceResource/);
 assert.match(editor.slice(deleteStart,deleteEnd),/const removedResourceIds=/);
 assert.match(editor.slice(deleteStart,deleteEnd),/removeWorkspaceResource/);
});

test('Business Projects supports independent status and priority filters',()=>{
 for(const id of ['business-project-status-filter','business-project-priority-filter'])assert.ok(html.includes('id="'+id+'"'),id);
 assert.ok(editor.includes("projectStatusFilter='',projectPriorityFilter=''"));
 assert.ok(editor.includes("project.status===projectStatusFilter"));
 assert.ok(editor.includes("project.priority===projectPriorityFilter"));
 assert.ok(editor.includes("addEventListener('change',e=>{projectStatusFilter=e.target.value"));
 assert.ok(editor.includes("addEventListener('change',e=>{projectPriorityFilter=e.target.value"));
 assert.match(css,/\.business-project-filters/);
});

test('creating or deleting a workspace clears stale Business project search and filters',()=>{
 const createStart=editor.indexOf("$('workspace-create-form').addEventListener");
 const createEnd=editor.indexOf("$('workspace-add').addEventListener",createStart);
 const deleteStart=editor.indexOf("$('workspace-delete').addEventListener");
 const deleteEnd=editor.indexOf("function setupPageFontSelector",deleteStart);
 const createHandler=editor.slice(createStart,createEnd),deleteHandler=editor.slice(deleteStart,deleteEnd);
 for(const field of ['projectSearch=\'\'','projectStatusFilter=\'\'','projectPriorityFilter=\'\'']){assert.ok(createHandler.includes(field));assert.ok(deleteHandler.includes(field));}
 assert.ok(createHandler.includes("$('business-project-status-filter').value=''"));
 assert.ok(createHandler.includes("$('business-project-priority-filter').value=''"));
 assert.ok(deleteHandler.includes("$('business-project-status-filter').value=''"));
 assert.ok(deleteHandler.includes("$('business-project-priority-filter').value=''"));
});

test('Business Resources page has working local Workspace service CRUD methods',()=>{
 const service=require('../src/workspace-service');
 for(const method of ['createResource','updateResource','deleteResource','searchResources'])assert.equal(typeof service[method],'function',method);assert.equal(service.createWorkspace({name:'Local Business',type:'business'}).pages.find(page=>page.title==='Resources').kind,'business-resources');
});

test('Workspace Home exposes local backup and non-destructive restore actions',()=>{for(const id of ['workspace-home-backup-button','workspace-home-restore-button','workspace-home-backup-status'])assert.ok(html.includes('id="'+id+'"'),id);assert.ok(editor.includes('saveWorkspaceBackup(await window.BrightdeskWorkspacePictures.withData(workspaces))'));assert.ok(editor.includes('restoreAsCopies(workspaces,backup.workspaces)'));assert.ok(editor.includes('Your existing workspaces will stay unchanged'));assert.ok(html.indexOf('src="workspace-backup.js"')<html.indexOf('src="workspace-editor.js"'));assert.match(css,/\.workspace-home-backup-actions/);assert.ok(html.includes('Backups include your local workspace records and are not password-protected'));});

test('new pages use an accessible in-app template dialog',()=>{
 for(const id of ['workspace-page-dialog','workspace-page-form','workspace-page-title-input','workspace-page-template','workspace-page-cancel'])assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/<dialog[^>]*id="workspace-page-dialog"/);
 assert.match(html,/value="meeting-notes"/);
 assert.match(editor,/workspacePageDialog\.showModal\(\)/);
 assert.match(editor,/template:\s*templateSelect\.value/);
 assert.match(css,/\.workspace-page-dialog/);
 assert.doesNotMatch(editor,/title=prompt\('Page title','New page'\)/);
});

test('Business Home provides direct shortcuts to all Business work areas',()=>{
 const buttons=['workspace-home-open-overview','workspace-home-open-projects','workspace-home-open-clients','workspace-home-open-meetings','workspace-home-open-operations','workspace-home-open-goals','workspace-home-open-resources'];
 for(const id of buttons)assert.ok(html.includes('id="'+id+'"'),id);
 for(const kind of ['business-clients','business-meetings','business-operations','business-goals','business-resources'])assert.ok(editor.includes("openBusinessPage('"+kind+"')"));
 for(const id of ['workspace-home-open-clients','workspace-home-open-meetings','workspace-home-open-operations','workspace-home-open-goals','workspace-home-open-resources'])assert.ok(editor.includes("$('"+id+"').hidden=currentContext!=='business';"),id);
});

test('Workspace restore rolls back in-memory records when local persistence fails',()=>{
 assert.match(editor,/function invalidateNativePageSearch\(\)\{nativePageSearchToken\+\+;nativePageSearchCache=null;nativePageSearchPending=null;\}/);
 assert.match(editor,/function save\(\)\{invalidateNativePageSearch\(\);return window\.BrightdeskFrame\?\.isStarted\(\)\?window\.BrightdeskFrame\.changed\(\):write\(\);\}/);
 assert.match(editor,/function write\(\)\{try\{localStorage\.setItem\(KEY,JSON\.stringify\(workspaces\)\);status\('Saved on this device'\);return true;\}catch\(e\)\{status\('Could not save workspace: '\+e\.message\);return false;\}\}/);
 assert.ok(editor.includes("if(!save()){workspaces=previousWorkspaces;currentContext=previousContext;render();throw new Error('The restored workspaces could not be saved. Your existing data has been kept.');}"));
});

test('Workspace page creation rolls back when local persistence fails',()=>{
 assert.match(editor,/const previousWorkspaces=workspaces\.slice\(\)/);
 assert.match(editor,/if\(!save\(\)\)\{\s*workspaces=previousWorkspaces;pageId=previousPageId;homeView=previousHomeView;\s*render\(\);\$\('workspace-page-error'\)\.textContent='Page could not be saved\. Your existing workspace was kept unchanged\.';\s*return;/);
});

test('page and workspace rename use an accessible in-app dialog instead of browser prompts',()=>{
 for(const id of ['workspace-rename-dialog','workspace-rename-form','workspace-rename-title-input','workspace-rename-cancel'])assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/<dialog[^>]*id="workspace-rename-dialog"/);
 assert.ok(editor.includes("openWorkspaceRename('page')"));
 assert.ok(editor.includes("openWorkspaceRename('workspace')"));
 assert.match(editor,/workspaceRenameDialog\.showModal\(\)/);
 assert.doesNotMatch(editor,/prompt\('Page title'/);
 assert.doesNotMatch(editor,/prompt\('Workspace name'/);
});
test('shared Workspace updates roll back when local persistence fails',()=>{
 assert.match(editor,/const previous=workspaces\.slice\(\);\s*workspaces\[i\]=next;\s*if\(!save\(\)\)\{workspaces=previous;render\(\);return false;\}/);
});
