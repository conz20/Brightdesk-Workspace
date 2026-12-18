// Keeps this script's names out of the scope that all page scripts share.
(() => {
'use strict';
const BLOCK_TYPES=new Set(['paragraph','heading','bullet','callout','divider','checklist']);
const WORKSPACE_TYPES=new Set(['personal','business']);
const makeId=p=>globalThis.crypto?.randomUUID?.()||`${p}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
const stamp=v=>{const d=v instanceof Date?v:new Date(v||Date.now());if(Number.isNaN(d.getTime()))throw new Error('A valid date and time is required.');return d.toISOString();};
const required=(v,label,max=120)=>{const s=String(v??'').trim();if(!s)throw new Error(`${label} is required.`);if(s.length>max)throw new Error(`${label} is too long.`);return s;};
function clone(w){if(!w||!w.id||!Array.isArray(w.pages))throw new Error('A valid workspace is required.');return{...w,pages:w.pages.map(p=>({...p,blocks:(Array.isArray(p.blocks)?p.blocks:[]).map(b=>({...b,items:b.items?.map(i=>({...i}))||[]}))})),projects:Array.isArray(w.projects)?w.projects.map(project=>({...project})):[]};}
function findPage(w,id){const p=w.pages.find(x=>x.id===id);if(!p)throw new Error('Page not found.');return p;}
function findBlock(p,id){const b=p.blocks.find(x=>x.id===id);if(!b)throw new Error('Block not found.');return b;}
function createWorkspace(input={},opts={}){
 const now=stamp(opts.now),name=required(input.name,'Workspace name'),type=input.type??'personal';
 if(!WORKSPACE_TYPES.has(type))throw new Error('Workspace type must be Personal or Business.');
 const templates=type==='business'?[
  ['Business overview','Business overview','Your local home for business priorities, active projects and important decisions.'],
  ['Clients and contacts','Clients and contacts','Keep local client, organisation and contact notes together. Add structured contact records in a later Business update.'],
  ['Projects','Projects','Capture project briefs, objectives, milestones, deliverables and next actions.'],
  ['Meetings and decisions','Meetings and decisions','Record agendas, meeting notes, decisions and follow-up actions.'],
  ['Operations and procedures','Operations and procedures','Organise business procedures, policies, onboarding notes and repeatable checklists.'],
  ['Goals and planning','Goals and planning','Set out business objectives, initiatives, review notes and progress.']
 ]:[
  ['Getting started','Welcome to your workspace','Bring notes, checklists and project information together here.']
 ];
 const pages=templates.map(([title,heading,body],index)=>({id:index===0?(opts.pageId||makeId('page')):makeId('page'),title,...(type==='business'&&title==='Projects'?{kind:'business-projects'}:{}),blocks:[{id:makeId('block'),type:'heading',content:heading,items:[]},{id:makeId('block'),type:'paragraph',content:body,items:[]}],createdAt:now,updatedAt:now}));
 return{id:opts.id||makeId('workspace'),name,type,description:String(input.description??''),pages,projects:[],createdAt:now,updatedAt:now};
}
function migrateWorkspaces(items){
 if(!Array.isArray(items))return[];
 return items.filter(w=>w&&w.id&&Array.isArray(w.pages)&&w.pages.length).map(w=>{
  const type=WORKSPACE_TYPES.has(w.type)?w.type:'personal';
  const pages=w.pages.map(page=>({...page,...(type==='business'&&page.title==='Projects'&&!page.kind?{kind:'business-projects'}:{})}));
  return{...w,type,pages,projects:Array.isArray(w.projects)?w.projects.filter(project=>project&&project.id&&typeof project.title==='string').map(project=>({...project})):[]};
 });
}
function renameWorkspace(w,name,opts={}){const n=clone(w);n.name=required(name,'Workspace name');n.updatedAt=stamp(opts.now);return n;}
function addPage(w,input={},opts={}){const n=clone(w),title=required(input.title,'Page title');if(n.pages.some(p=>p.title.toLowerCase()===title.toLowerCase()))throw new Error('A page with that title already exists.');const now=stamp(opts.now);n.pages.push({id:opts.id||makeId('page'),title,blocks:[],createdAt:now,updatedAt:now});n.updatedAt=now;return n;}
function renamePage(w,id,title,opts={}){const n=clone(w),page=findPage(n,id),next=required(title,'Page title');if(n.pages.some(p=>p.id!==id&&p.title.toLowerCase()===next.toLowerCase()))throw new Error('A page with that title already exists.');page.title=next;page.updatedAt=stamp(opts.now);n.updatedAt=page.updatedAt;return n;}
function deletePage(w,id,opts={}){const n=clone(w);if(n.pages.length===1)throw new Error('A workspace must keep at least one page.');if(!n.pages.some(p=>p.id===id))throw new Error('Page not found.');n.pages=n.pages.filter(p=>p.id!==id);n.updatedAt=stamp(opts.now);return n;}
function normalizeBlock(input={},opts={}){const type=input.type||'paragraph';if(!BLOCK_TYPES.has(type))throw new Error('Unsupported block type.');let content=String(input.content??'');if(type!=='divider'&&type!=='checklist')content=required(content,'Block content',10000);if(type==='divider')content='';const items=type==='checklist'?(Array.isArray(input.items)?input.items.map((item,i)=>({id:opts.itemIds?.[i]||makeId('item'),text:required(typeof item==='string'?item:item.text,'Checklist item',500),checked:typeof item==='object'&&item.checked===true})):[]):[];return{id:opts.id||makeId('block'),type,content,items};}
function addBlock(w,pageId,input={},opts={}){const n=clone(w),page=findPage(n,pageId),block=normalizeBlock(input,opts),now=stamp(opts.now);page.blocks.push(block);page.updatedAt=now;n.updatedAt=now;return n;}
function updateBlock(w,pageId,blockId,patch={},opts={}){const n=clone(w),page=findPage(n,pageId),block=findBlock(page,blockId);if(Object.hasOwn(patch,'content'))block.content=block.type==='divider'?'':required(patch.content,'Block content',10000);page.updatedAt=stamp(opts.now);n.updatedAt=page.updatedAt;return n;}
function deleteBlock(w,pageId,blockId,opts={}){const n=clone(w),page=findPage(n,pageId);if(!page.blocks.some(b=>b.id===blockId))throw new Error('Block not found.');page.blocks=page.blocks.filter(b=>b.id!==blockId);page.updatedAt=stamp(opts.now);n.updatedAt=page.updatedAt;return n;}
function moveBlock(w,pageId,blockId,direction,opts={}){const n=clone(w),page=findPage(n,pageId),i=page.blocks.findIndex(b=>b.id===blockId);if(i<0)throw new Error('Block not found.');if(!['up','down'].includes(direction))throw new Error('Choose up or down.');const j=direction==='up'?i-1:i+1;if(j>=0&&j<page.blocks.length)[page.blocks[i],page.blocks[j]]=[page.blocks[j],page.blocks[i]];page.updatedAt=stamp(opts.now);n.updatedAt=page.updatedAt;return n;}
function addChecklistItem(w,pageId,blockId,text,opts={}){const n=clone(w),page=findPage(n,pageId),block=findBlock(page,blockId);if(block.type!=='checklist')throw new Error('That block is not a checklist.');block.items.push({id:opts.id||makeId('item'),text:required(text,'Checklist item',500),checked:false});page.updatedAt=stamp(opts.now);n.updatedAt=page.updatedAt;return n;}
function updateChecklistItem(w,pageId,blockId,itemId,patch={},opts={}){const n=clone(w),page=findPage(n,pageId),block=findBlock(page,blockId);if(block.type!=='checklist')throw new Error('That block is not a checklist.');const item=block.items.find(i=>i.id===itemId);if(!item)throw new Error('Checklist item not found.');if(Object.hasOwn(patch,'text'))item.text=required(patch.text,'Checklist item',500);if(Object.hasOwn(patch,'checked'))item.checked=patch.checked===true;page.updatedAt=stamp(opts.now);n.updatedAt=page.updatedAt;return n;}
function toggleChecklistItem(w,pageId,blockId,itemId,checked,opts={}){return updateChecklistItem(w,pageId,blockId,itemId,{checked},opts);}
function deleteChecklistItem(w,pageId,blockId,itemId,opts={}){const n=clone(w),page=findPage(n,pageId),block=findBlock(page,blockId);if(block.type!=='checklist')throw new Error('That block is not a checklist.');if(!block.items.some(i=>i.id===itemId))throw new Error('Checklist item not found.');block.items=block.items.filter(i=>i.id!==itemId);page.updatedAt=stamp(opts.now);n.updatedAt=page.updatedAt;return n;}
function deleteWorkspace(workspaces,id){if(!Array.isArray(workspaces))throw new Error('A workspace list is required.');const target=workspaces.find(w=>w.id===id);if(!target)throw new Error('Workspace not found.');const type=WORKSPACE_TYPES.has(target.type)?target.type:'personal';if(workspaces.filter(w=>(WORKSPACE_TYPES.has(w.type)?w.type:'personal')===type).length<=1)throw new Error('Keep at least one '+type+' workspace.');return workspaces.filter(w=>w.id!==id);}
function searchPages(w,query){const q=String(query||'').trim().toLowerCase();return w.pages.filter(p=>!q||p.title.toLowerCase().includes(q)||p.blocks.some(b=>b.content.toLowerCase().includes(q)||b.items.some(i=>i.text.toLowerCase().includes(q)))).map(p=>({...p,blocks:p.blocks.map(b=>({...b,items:b.items.map(i=>({...i}))}))}));}
const PROJECT_STATUSES=new Set(['not-started','in-progress','on-hold','completed']);
const PROJECT_PRIORITIES=new Set(['low','normal','high']);
function normalizeProjectDate(value){
 if(value===undefined||value===null||value==='')return'';
 const date=String(value).trim();
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error('Due date must use YYYY-MM-DD.');
 const parsed=new Date(date+'T00:00:00.000Z');
 if(Number.isNaN(parsed.getTime())||parsed.toISOString().slice(0,10)!==date)throw new Error('Due date must be a valid calendar date.');
 return date;
}
function ensureBusinessWorkspace(w){
 if(!w||w.type!=='business')throw new Error('Business projects can only be stored in a Business workspace.');
}
function createProject(w,input={},opts={}){
 ensureBusinessWorkspace(w);
 const n=clone(w),title=required(input.title,'Project title',160);
 if(n.projects.some(project=>project.title.toLowerCase()===title.toLowerCase()))throw new Error('A project with that title already exists.');
 const status=input.status??'not-started',priority=input.priority??'normal';
 if(!PROJECT_STATUSES.has(status))throw new Error('Choose a valid project status.');
 if(!PROJECT_PRIORITIES.has(priority))throw new Error('Choose a valid project priority.');
 const now=stamp(opts.now);
 const project={id:opts.id||makeId('project'),title,description:String(input.description??'').trim().slice(0,4000),status,priority,dueDate:normalizeProjectDate(input.dueDate),createdAt:now,updatedAt:now};
 n.projects.push(project);n.updatedAt=now;return n;
}
function updateProject(w,projectId,patch={},opts={}){
 ensureBusinessWorkspace(w);
 const n=clone(w),project=n.projects.find(item=>item.id===projectId);
 if(!project)throw new Error('Project not found.');
 if(Object.hasOwn(patch,'title')){
  const title=required(patch.title,'Project title',160);
  if(n.projects.some(item=>item.id!==projectId&&item.title.toLowerCase()===title.toLowerCase()))throw new Error('A project with that title already exists.');
  project.title=title;
 }
 if(Object.hasOwn(patch,'description'))project.description=String(patch.description??'').trim().slice(0,4000);
 if(Object.hasOwn(patch,'status')){
  if(!PROJECT_STATUSES.has(patch.status))throw new Error('Choose a valid project status.');
  project.status=patch.status;
 }
 if(Object.hasOwn(patch,'priority')){
  if(!PROJECT_PRIORITIES.has(patch.priority))throw new Error('Choose a valid project priority.');
  project.priority=patch.priority;
 }
 if(Object.hasOwn(patch,'dueDate'))project.dueDate=normalizeProjectDate(patch.dueDate);
 project.updatedAt=stamp(opts.now);n.updatedAt=project.updatedAt;return n;
}
function deleteProject(w,projectId,opts={}){
 ensureBusinessWorkspace(w);
 const n=clone(w);
 if(!n.projects.some(project=>project.id===projectId))throw new Error('Project not found.');
 n.projects=n.projects.filter(project=>project.id!==projectId);n.updatedAt=stamp(opts.now);return n;
}
function searchProjects(w,query=''){
 ensureBusinessWorkspace(w);
 const q=String(query??'').trim().toLowerCase();
 return(Array.isArray(w.projects)?w.projects:[]).filter(project=>!q||[project.title,project.description,project.status,project.priority].some(value=>String(value??'').toLowerCase().includes(q))).map(project=>({...project}));
}
const api={createWorkspace,migrateWorkspaces,createProject,updateProject,deleteProject,searchProjects,renameWorkspace,addPage,renamePage,deletePage,addBlock,updateBlock,deleteBlock,moveBlock,addChecklistItem,updateChecklistItem,toggleChecklistItem,deleteChecklistItem,deleteWorkspace,searchPages};if(typeof window!=='undefined')window.BrightdeskWorkspaceService=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
