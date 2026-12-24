(function(){
'use strict';
const $=id=>document.getElementById(id),KEY='brightdesk-workspaces-v1',api=()=>window.BrightdeskWorkspaceService;
const workspacePageDialog=$('workspace-page-dialog'),workspacePageTitleInput=$('workspace-page-title-input'),templateSelect=$('workspace-page-template');
const workspaceRenameDialog=$('workspace-rename-dialog'),workspaceRenameForm=$('workspace-rename-form'),workspaceRenameTitleInput=$('workspace-rename-title-input'),workspaceRenameHeading=$('workspace-rename-dialog-title'),workspaceRenameDescription=$('workspace-rename-dialog-description');
let workspaceRenameMode='workspace',workspaceRenameTargetId=null;
const workspacePageTemplateTitles={blank:'New page','project-brief':'Project brief','meeting-notes':'Meeting notes','decision-record':'Decision record',procedure:'Procedure','personal-plan':'Personal plan'};
let lastSuggestedPageTitle='New page';
const workspaceTypography = window.BrightdeskWorkspaceTypography;
if (!workspaceTypography) throw new Error('Brightdesk Workspace typography helper was not loaded.');
let workspaces=[],workspaceId=null,pageId=null,search='',projectSearch='',projectStatusFilter='',projectPriorityFilter='',clientSearch='',meetingSearch='',operationSearch='',goalSearch='',resourceSearch='',selectedWorkspaceResource=null,currentContext='personal',homeView=true;
let nativePageSearchCache=null,nativePageSearchPending=null,nativePageSearchToken=0;
const closedPages=new Set();
const current=()=>workspaces.find(w=>w.id===workspaceId)||null;
const page=()=>current()?.pages.find(p=>p.id===pageId)||current()?.pages[0]||null;
const status=m=>{$('workspace-status').textContent=m;};
// The separate window has the AutoSave switch. Everywhere else changes are always saved.
function invalidateNativePageSearch(){nativePageSearchToken++;nativePageSearchCache=null;nativePageSearchPending=null;}
function save(){invalidateNativePageSearch();return window.BrightdeskFrame?.isStarted()?window.BrightdeskFrame.changed():write();}
const arrange=()=>{if(window.BrightdeskFrame?.isStarted())window.BrightdeskProductWindow.arrange();};
function write(){try{localStorage.setItem(KEY,JSON.stringify(workspaces));status('Saved on this device');return true;}catch(e){status('Could not save workspace: '+e.message);return false;}}
function load(){
 try{const data=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(data)){workspaces=api().migrateWorkspaces(data);
  // Only when the workspaces were read: otherwise their pictures could be taken for unused ones.
  window.BrightdeskWorkspaceFiles.tidy(api().picturesIn(workspaces)).catch(error=>console.warn('Unused pictures could not be removed.',error));}}catch(e){status('Could not load saved workspaces: '+e.message);}
 if(!workspaces.length)workspaces=[api().createWorkspace({name:'My workspace',type:'personal'})];
 currentContext='personal';
 const first=workspaces.find(w=>w.type===currentContext)||workspaces[0];
 currentContext=first.type==='business'?'business':'personal';
 workspaceId=first.id;pageId=first.pages[0]?.id||null;homeView=true;
 save();render();
}
function apply(next){
 const i=workspaces.findIndex(w=>w.id===next.id);
 if(i<0){status('The selected workspace is no longer available.');return false;}
 next=api().keepSame(workspaces[i],next);
 const previous=workspaces.slice();
 workspaces[i]=next;
 if(!save()){workspaces=previous;render();return false;}
 render();return true;
}
// Keeps a change that is already on the screen, without drawing the page again.
function quiet(action){
 try{
  const next=api().keepSame(current(),action(api(),current(),page().id));
  workspaces[workspaces.findIndex(w=>w.id===next.id)]=next;
  return save();
 }catch(e){status(e.message);return false;}
}
function button(text,title,action,cls='workspace-small-action'){const b=document.createElement('button');b.type='button';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);b.className=cls;b.addEventListener('click',action);return b;}
function renderBusinessProjects(w){
 const list=$('business-project-list'),allProjects=api().searchProjects(w,projectSearch);
 const projects=allProjects.filter(project=>(!projectStatusFilter||project.status===projectStatusFilter)&&(!projectPriorityFilter||project.priority===projectPriorityFilter));
 $('business-project-count').textContent=projectSearch||projectStatusFilter||projectPriorityFilter
  ? projects.length+' of '+allProjects.length+' projects'
  : allProjects.length+' project'+(allProjects.length===1?'':'s');
 $('business-project-search').value=projectSearch;
 $('business-project-status-filter').value=projectStatusFilter;
 $('business-project-priority-filter').value=projectPriorityFilter;
 $('business-project-empty').hidden=projects.length>0;
 $('business-project-empty').textContent=projectSearch||projectStatusFilter||projectPriorityFilter
  ? 'No projects match the current search and filters.'
  : 'No projects yet. Add your first business project below.';
 list.innerHTML='';
 const statusOptions=[['not-started','Not started'],['in-progress','In progress'],['on-hold','On hold'],['completed','Completed']];
 const priorityOptions=[['low','Low'],['normal','Normal'],['high','High']];
 projects.forEach(project=>{
  const card=document.createElement('article');card.className='business-project-card';card.setAttribute('role','listitem');
  const heading=document.createElement('div');heading.className='business-project-card-heading';
  const title=document.createElement('input');title.type='text';title.maxLength=160;title.value=project.title;title.setAttribute('aria-label','Project title');title.className='business-project-title';
  const remove=button('Delete','Delete '+project.title,()=>{if(confirm('Delete the '+project.title+' project?')){try{apply(api().deleteProject(w,project.id));}catch(error){$('business-project-status').textContent=error.message;}}},'workspace-small-action workspace-delete-action');
  heading.append(title,remove);card.append(heading);
  const description=document.createElement('textarea');description.rows=2;description.maxLength=4000;description.value=project.description||'';description.placeholder='Add a short project description';description.setAttribute('aria-label','Project description');description.className='business-project-description';
  card.append(description);
  const fields=document.createElement('div');fields.className='business-project-fields';
  const addSelect=(labelText,field,value,options)=>{
   const label=document.createElement('label');label.className='business-project-field';const caption=document.createElement('span');caption.textContent=labelText;const select=document.createElement('select');select.setAttribute('aria-label',labelText+' for '+project.title);options.forEach(([optionValue,optionLabel])=>{const option=document.createElement('option');option.value=optionValue;option.textContent=optionLabel;select.append(option);});select.value=value;select.addEventListener('change',()=>change({[field]:select.value}));label.append(caption,select);fields.append(label);
  };
  const addDate=()=>{
   const label=document.createElement('label');label.className='business-project-field';const caption=document.createElement('span');caption.textContent='Due date';const input=document.createElement('input');input.type='date';input.value=project.dueDate||'';input.setAttribute('aria-label','Due date for '+project.title);input.addEventListener('change',()=>change({dueDate:input.value}));label.append(caption,input);fields.append(label);
  };
  const change=patch=>{try{apply(api().updateProject(w,project.id,patch));$('business-project-status').textContent='Project saved on this device.';}catch(error){$('business-project-status').textContent=error.message;}};
  title.addEventListener('change',()=>change({title:title.value}));
  description.addEventListener('change',()=>change({description:description.value}));
  addSelect('Status','status',project.status,statusOptions);
  addSelect('Priority','priority',project.priority,priorityOptions);
  addDate();
  card.append(fields);list.append(card);
 });
}
function renderBusinessClients(w){
 const createProjectSelect=$('business-client-projects-input');
 const previouslySelected=new Set([...createProjectSelect.selectedOptions].map(option=>option.value));
 createProjectSelect.innerHTML='';
 (w.projects||[]).forEach(project=>{const option=document.createElement('option');option.value=project.id;option.textContent=project.title;option.selected=previouslySelected.has(project.id);createProjectSelect.append(option);});
 if(!(w.projects||[]).length){const option=document.createElement('option');option.textContent='Create a project first';option.disabled=true;createProjectSelect.append(option);}
 const list=$('business-client-list'),clients=api().searchClients(w,clientSearch);
 $('business-client-count').textContent=clients.length+' client'+(clients.length===1?'':'s');
 $('business-client-search').value=clientSearch;
 $('business-client-empty').hidden=clients.length>0;
 $('business-client-empty').textContent=clientSearch?'No clients or contacts match your search.':'No clients or contacts yet. Add your first client below.';
 list.innerHTML='';
 clients.forEach(client=>{
  const card=document.createElement('article');card.className='business-client-card';card.setAttribute('role','listitem');
  const heading=document.createElement('div');heading.className='business-client-card-heading';
  const name=document.createElement('input');name.type='text';name.maxLength=160;name.value=client.name;name.className='business-client-name';name.setAttribute('aria-label','Client or organisation name');
  const remove=button('Delete','Delete '+client.name,()=>{if(confirm('Delete '+client.name+' from this local client directory?')){try{apply(api().deleteClient(w,client.id));}catch(error){$('business-client-status').textContent=error.message;}}},'workspace-small-action workspace-delete-action');
  heading.append(name,remove);card.append(heading);
  const fields=document.createElement('div');fields.className='business-client-fields';
  const addInput=(labelText,field,value,type='text')=>{
   const label=document.createElement('label');label.className='business-client-field';const caption=document.createElement('span');caption.textContent=labelText;const input=document.createElement('input');input.type=type;input.maxLength=field==='email'?254:160;input.value=value||'';input.setAttribute('aria-label',labelText+' for '+client.name);input.addEventListener('change',()=>change({[field]:input.value}));label.append(caption,input);fields.append(label);
  };
  const change=patch=>{try{apply(api().updateClient(w,client.id,patch));$('business-client-status').textContent='Client details saved on this device.';}catch(error){$('business-client-status').textContent=error.message;}};
  name.addEventListener('change',()=>change({name:name.value}));
  addInput('Contact person','contactName',client.contactName);
  addInput('Email address','email',client.email,'email');
  addInput('Phone','phone',client.phone,'tel');
  const notesLabel=document.createElement('label');notesLabel.className='business-client-field business-client-notes';const notesCaption=document.createElement('span');notesCaption.textContent='Notes';const notes=document.createElement('textarea');notes.rows=2;notes.maxLength=4000;notes.value=client.notes||'';notes.setAttribute('aria-label','Notes for '+client.name);notes.addEventListener('change',()=>change({notes:notes.value}));notesLabel.append(notesCaption,notes);card.append(fields,notesLabel);
  const projectLabel=document.createElement('label');projectLabel.className='business-client-field business-client-related';const projectCaption=document.createElement('span');projectCaption.textContent='Related projects';const projectSelect=document.createElement('select');projectSelect.multiple=true;projectSelect.size=Math.max(2,Math.min(4,w.projects.length||2));projectSelect.setAttribute('aria-label','Related projects for '+client.name);
  const linked=new Set(client.projectIds||[]);
  (w.projects||[]).forEach(project=>{const option=document.createElement('option');option.value=project.id;option.textContent=project.title;option.selected=linked.has(project.id);projectSelect.append(option);});
  if(!(w.projects||[]).length){const option=document.createElement('option');option.textContent='Create a project first';option.disabled=true;projectSelect.append(option);}
  projectSelect.addEventListener('change',()=>change({projectIds:[...projectSelect.selectedOptions].map(option=>option.value)}));
  projectLabel.append(projectCaption,projectSelect);card.append(projectLabel);list.append(card);
 });
}
function renderBusinessMeetings(w){
 const list=$('business-meeting-list'),meetings=api().searchMeetings(w,meetingSearch);
 $('business-meeting-count').textContent=meetings.length+' record'+(meetings.length===1?'':'s');
 $('business-meeting-search').value=meetingSearch;
 $('business-meeting-empty').hidden=meetings.length>0;
 $('business-meeting-empty').textContent=meetingSearch?'No meetings or decisions match your search.':'No meeting or decision records yet. Add the first record below.';
 list.innerHTML='';
 meetings.forEach(record=>{
  const card=document.createElement('article');card.className='business-meeting-card';card.setAttribute('role','listitem');
  const heading=document.createElement('div');heading.className='business-meeting-card-heading';
  const kindLabel=document.createElement('label');kindLabel.className='business-meeting-kind-field';const kindCaption=document.createElement('span');kindCaption.textContent='Record type';const kind=document.createElement('select');kind.setAttribute('aria-label','Record type for '+record.title);
  [['meeting','Meeting'],['decision','Decision']].forEach(([value,label])=>{const option=document.createElement('option');option.value=value;option.textContent=label;kind.append(option);});kind.value=record.kind;
  const title=document.createElement('input');title.type='text';title.maxLength=160;title.value=record.title;title.className='business-meeting-title';title.setAttribute('aria-label','Meeting or decision title');
  const remove=button('Delete','Delete '+record.title,()=>{if(confirm('Delete this '+record.kind+' record?')){try{apply(api().deleteMeeting(w,record.id));}catch(error){$('business-meeting-status').textContent=error.message;}}},'workspace-small-action workspace-delete-action');
  kindLabel.append(kindCaption,kind);heading.append(kindLabel,title,remove);card.append(heading);
  const change=patch=>{try{apply(api().updateMeeting(w,record.id,patch));$('business-meeting-status').textContent='Record saved on this device.';}catch(error){$('business-meeting-status').textContent=error.message;}};
  kind.addEventListener('change',()=>change({kind:kind.value}));
  title.addEventListener('change',()=>change({title:title.value}));
  const details=document.createElement('div');details.className='business-meeting-fields';
  const addInput=(captionText,field,value,type='text')=>{
   const label=document.createElement('label');label.className='business-meeting-field';const caption=document.createElement('span');caption.textContent=captionText;const input=document.createElement('input');input.type=type;input.value=value||'';input.setAttribute('aria-label',captionText+' for '+record.title);input.addEventListener('change',()=>change({[field]:input.value}));label.append(caption,input);details.append(label);
  };
  const addArea=(captionText,field,value,rows,max)=>{
   const label=document.createElement('label');label.className='business-meeting-field business-meeting-area';const caption=document.createElement('span');caption.textContent=captionText;const area=document.createElement('textarea');area.rows=rows;area.maxLength=max;area.value=value||'';area.setAttribute('aria-label',captionText+' for '+record.title);area.addEventListener('change',()=>change({[field]:area.value}));label.append(caption,area);details.append(label);
  };
  addInput('Date','date',record.date,'date');
  addInput('Attendees or stakeholders','attendees',record.attendees);
  addArea('Agenda','agenda',record.agenda,2,4000);
  addArea('Meeting notes or context','notes',record.notes,3,8000);
  addArea('Decision or outcome','decision',record.decision,2,4000);
  addArea('Follow-up actions','actions',record.actions,2,4000);
  card.append(details);list.append(card);
 });
}
function openBusinessPage(kind){
 const target=current()?.pages.find(item=>item.kind===kind);
 if(target){pageId=target.id;homeView=false;render();}
}
function formatResourceSize(bytes){
 const size=Number(bytes)||0;
 if(size<1024)return size+' B';
 if(size<1024*1024)return (size/1024).toFixed(1)+' KB';
 return (size/(1024*1024)).toFixed(1)+' MB';
}
async function clearPendingWorkspaceResource(){
 const selected=selectedWorkspaceResource;selectedWorkspaceResource=null;
 $('business-resource-picked-file').textContent='No file selected.';
 $('business-resource-title-input').value='';
 $('business-resource-submit').disabled=true;
 $('business-resource-clear-file').hidden=true;
 if(selected?.id){try{await window.brightdesk.removeWorkspaceResource(selected.id);}catch{}}
}
function renderBusinessResources(w){
 const list=$('business-resource-list'),resources=api().searchResources(w,resourceSearch);
 $('business-resource-count').textContent=resources.length+' resource'+(resources.length===1?'':'s');
 $('business-resource-search').value=resourceSearch;
 $('business-resource-empty').hidden=resources.length>0;
 $('business-resource-empty').textContent=resourceSearch?'No resources match your search.':'No resources yet. Choose a local file to add the first reference.';
 list.innerHTML='';
 const createProjectSelect=$('business-resource-projects-input');
 const previouslySelected=new Set([...createProjectSelect.selectedOptions].map(option=>option.value));
 createProjectSelect.innerHTML='';
 (w.projects||[]).forEach(project=>{const option=document.createElement('option');option.value=project.id;option.textContent=project.title;option.selected=previouslySelected.has(project.id);createProjectSelect.append(option);});
 if(!(w.projects||[]).length){const option=document.createElement('option');option.textContent='Create a project first';option.disabled=true;createProjectSelect.append(option);}
 resources.forEach(resource=>{
  const card=document.createElement('article');card.className='business-resource-card';card.setAttribute('role','listitem');
  const heading=document.createElement('div');heading.className='business-resource-card-heading';
  const title=document.createElement('input');title.type='text';title.maxLength=180;title.value=resource.title;title.className='business-resource-title';title.setAttribute('aria-label','Resource title');
  const remove=button('Remove','Remove '+resource.title+' reference',async()=>{
   if(!confirm('Remove this file reference from Workspace? The original file will not be deleted.'))return;
   try{
    const next=api().deleteResource(w,resource.id);
    const stillReferenced=workspaces.some(item=>item.id!==w.id&&(item.resources||[]).some(entry=>entry.id===resource.id));
    apply(next);
    if(!stillReferenced){
     try{await window.brightdesk.removeWorkspaceResource(resource.id);}
     catch(error){$('business-resource-status').textContent='The reference was removed, but its local link could not be cleaned up: '+error.message;return;}
    }
    $('business-resource-status').textContent='File reference removed. The original file has been kept.';
   }catch(error){$('business-resource-status').textContent=error.message;}
  },'workspace-small-action workspace-delete-action');
  heading.append(title,remove);card.append(heading);
  const fileInfo=document.createElement('p');fileInfo.className='business-resource-file-info';fileInfo.textContent=resource.fileName+' · '+formatResourceSize(resource.size);
  card.append(fileInfo);
  const change=patch=>{try{apply(api().updateResource(w,resource.id,patch));$('business-resource-status').textContent='Resource details saved on this device.';}catch(error){$('business-resource-status').textContent=error.message;}};
  title.addEventListener('change',()=>change({title:title.value}));
  const fields=document.createElement('div');fields.className='business-resource-fields';
  const addInput=(captionText,field,value)=>{
   const label=document.createElement('label');label.className='business-resource-field';const caption=document.createElement('span');caption.textContent=captionText;const input=document.createElement('input');input.type='text';input.value=value||'';input.setAttribute('aria-label',captionText+' for '+resource.title);input.addEventListener('change',()=>change({[field]:input.value}));label.append(caption,input);fields.append(label);
  };
  addInput('Category','category',resource.category);
  const projectLabel=document.createElement('label');projectLabel.className='business-resource-field';const projectCaption=document.createElement('span');projectCaption.textContent='Related projects';const projectSelect=document.createElement('select');projectSelect.multiple=true;projectSelect.size=Math.max(2,Math.min(4,w.projects.length||2));projectSelect.setAttribute('aria-label','Related projects for '+resource.title);
  const linked=new Set(resource.projectIds||[]);
  (w.projects||[]).forEach(project=>{const option=document.createElement('option');option.value=project.id;option.textContent=project.title;option.selected=linked.has(project.id);projectSelect.append(option);});
  if(!(w.projects||[]).length){const option=document.createElement('option');option.textContent='Create a project first';option.disabled=true;projectSelect.append(option);}
  projectSelect.addEventListener('change',()=>change({projectIds:[...projectSelect.selectedOptions].map(option=>option.value)}));
  projectLabel.append(projectCaption,projectSelect);fields.append(projectLabel);card.append(fields);
  const description=document.createElement('textarea');description.rows=2;description.maxLength=2000;description.value=resource.description||'';description.placeholder='Add a note about this resource';description.setAttribute('aria-label','Description for '+resource.title);description.className='business-resource-description';description.addEventListener('change',()=>change({description:description.value}));card.append(description);
  const actions=document.createElement('div');actions.className='business-resource-actions';
  const open=button('Open file','Open '+resource.fileName,async()=>{try{await window.brightdesk.openWorkspaceResource(resource.id);$('business-resource-status').textContent='Opened '+resource.fileName+'.';}catch(error){$('business-resource-status').textContent=error.message;}},'secondary');
  actions.append(open);card.append(actions);list.append(card);
 });
}
function renderBusinessGoals(w){
 const list=$('business-goal-list'),goals=api().searchGoals(w,goalSearch);
 $('business-goal-count').textContent=goals.length+' goal'+(goals.length===1?'':'s');
 $('business-goal-search').value=goalSearch;
 $('business-goal-empty').hidden=goals.length>0;
 $('business-goal-empty').textContent=goalSearch?'No goals match your search.':'No business goals yet. Add your first objective below.';
 list.innerHTML='';
 goals.forEach(goal=>{
  const card=document.createElement('article');card.className='business-goal-card';card.setAttribute('role','listitem');
  const heading=document.createElement('div');heading.className='business-goal-card-heading';
  const title=document.createElement('input');title.type='text';title.maxLength=180;title.value=goal.title;title.className='business-goal-title';title.setAttribute('aria-label','Goal title');
  const remove=button('Delete','Delete '+goal.title,()=>{if(confirm('Delete the '+goal.title+' goal?')){try{apply(api().deleteGoal(w,goal.id));}catch(error){$('business-goal-status').textContent=error.message;}}},'workspace-small-action workspace-delete-action');
  heading.append(title,remove);card.append(heading);
  const change=patch=>{try{apply(api().updateGoal(w,goal.id,patch));$('business-goal-status').textContent='Goal saved on this device.';}catch(error){$('business-goal-status').textContent=error.message;}};
  title.addEventListener('change',()=>change({title:title.value}));
  const fields=document.createElement('div');fields.className='business-goal-fields';
  const addInput=(captionText,field,value,type='text',limits={})=>{
   const label=document.createElement('label');label.className='business-goal-field';const caption=document.createElement('span');caption.textContent=captionText;const input=document.createElement('input');input.type=type;input.value=value??'';if(limits.min!==undefined)input.min=String(limits.min);if(limits.max!==undefined)input.max=String(limits.max);if(limits.step!==undefined)input.step=String(limits.step);input.setAttribute('aria-label',captionText+' for '+goal.title);input.addEventListener('change',()=>change({[field]:type==='number'?Number(input.value):input.value}));label.append(caption,input);fields.append(label);
  };
  const addSelect=(captionText,field,value,options)=>{
   const label=document.createElement('label');label.className='business-goal-field';const caption=document.createElement('span');caption.textContent=captionText;const select=document.createElement('select');select.setAttribute('aria-label',captionText+' for '+goal.title);options.forEach(([key,name])=>{const option=document.createElement('option');option.value=key;option.textContent=name;select.append(option);});select.value=value;select.addEventListener('change',()=>change({[field]:select.value}));label.append(caption,select);fields.append(label);
  };
  addInput('Category','category',goal.category);
  addSelect('Status','status',goal.status,[['planned','Planned'],['in-progress','In progress'],['at-risk','At risk'],['completed','Completed']]);
  addInput('Target date','targetDate',goal.targetDate,'date');
  addInput('Progress (%)','progress',goal.progress,'number',{min:0,max:100,step:1});
  card.append(fields);
  const addArea=(captionText,field,value,rows,max)=>{
   const label=document.createElement('label');label.className='business-goal-field business-goal-area';const caption=document.createElement('span');caption.textContent=captionText;const area=document.createElement('textarea');area.rows=rows;area.maxLength=max;area.value=value||'';area.setAttribute('aria-label',captionText+' for '+goal.title);area.addEventListener('change',()=>change({[field]:area.value}));label.append(caption,area);card.append(label);
  };
  addArea('Description','description',goal.description,2,4000);
  addArea('How success will be measured','successMeasure',goal.successMeasure,2,2000);
  const progress=document.createElement('progress');progress.className='business-goal-progress';progress.max=100;progress.value=goal.progress;progress.setAttribute('aria-label',goal.title+' progress');card.append(progress);
  list.append(card);
 });
}
function renderBusinessOverview(w){
 const projects=api().searchProjects(w),clients=api().searchClients(w),meetings=api().searchMeetings(w),goals=api().searchGoals(w),operations=api().searchOperations(w);
 const active=projects.filter(project=>project.status!=='completed').length;
 const now=new Date(),today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 $('business-overview-project-count').textContent=String(active);
 $('business-overview-client-count').textContent=String(clients.length);
 $('business-overview-meeting-count').textContent=String(meetings.length);
 $('business-overview-goal-count').textContent=String(goals.length);
 const overdue=projects.filter(project=>project.status!=='completed'&&project.dueDate&&project.dueDate<today);
 const reviewDue=operations.filter(item=>item.status!=='retired'&&(item.status==='review'||(item.reviewDate&&item.reviewDate<=today)));
 const atRisk=goals.filter(goal=>goal.status==='at-risk');
 const attention=[
  ...overdue.sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).map(item=>({kind:'business-projects',type:'Overdue project',title:item.title,detail:'Due '+item.dueDate})),
  ...reviewDue.sort((a,b)=>String(a.reviewDate||'').localeCompare(String(b.reviewDate||''))).map(item=>({kind:'business-operations',type:'Review required',title:item.title,detail:item.reviewDate?'Review date '+item.reviewDate:'Marked for review'})),
  ...atRisk.map(item=>({kind:'business-goals',type:'At-risk goal',title:item.title,detail:item.progress+'% complete'}))
 ];
 $('business-overview-attention-count').textContent=String(attention.length);
 const attentionList=$('business-overview-attention-list');
 attentionList.innerHTML='';
 $('business-overview-attention-empty').hidden=attention.length>0;
 attention.forEach(record=>{
  const row=document.createElement('button');row.type='button';row.className='business-overview-attention-row';row.setAttribute('role','listitem');
  const copy=document.createElement('span');copy.className='business-overview-attention-copy';
  const title=document.createElement('strong');title.textContent=record.title;
  const type=document.createElement('small');type.textContent=record.type;
  const detail=document.createElement('span');detail.className='business-overview-row-meta';detail.textContent=record.detail;
  copy.append(title,type);row.append(copy,detail);
  row.addEventListener('click',()=>openBusinessPage(record.kind));
  attentionList.append(row);
 });
 const projectList=$('business-overview-project-list');projectList.innerHTML='';
 const dated=projects.filter(project=>project.status!=='completed'&&project.dueDate).sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).slice(0,5);
 $('business-overview-project-empty').hidden=dated.length>0;
 $('business-overview-project-empty').textContent=projects.length?'No outstanding project due dates have been added yet.':'Create a project to start tracking business work.';
 dated.forEach(project=>{
  const row=document.createElement('div');row.className='business-overview-row';
  const name=document.createElement('span');name.className='business-overview-row-title';name.textContent=project.title;
  const meta=document.createElement('span');meta.className='business-overview-row-meta';meta.textContent=project.dueDate+' · '+(project.dueDate<today?'Overdue':'Due')+' · '+project.status.replaceAll('-',' ');
  row.append(name,meta);projectList.append(row);
 });
 const meetingList=$('business-overview-meeting-list');meetingList.innerHTML='';
 const recent=meetings.sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0,4);
 $('business-overview-meeting-empty').hidden=recent.length>0;
 $('business-overview-meeting-empty').textContent='No meetings or decisions have been recorded yet.';
 recent.forEach(record=>{
  const row=document.createElement('div');row.className='business-overview-row';
  const name=document.createElement('span');name.className='business-overview-row-title';name.textContent=record.title;
  const meta=document.createElement('span');meta.className='business-overview-row-meta';meta.textContent=(record.kind==='decision'?'Decision':'Meeting')+(record.date?' · '+record.date:'');
  row.append(name,meta);meetingList.append(row);
 });
 $('business-overview-open-projects').onclick=()=>openBusinessPage('business-projects');
 $('business-overview-open-clients').onclick=()=>openBusinessPage('business-clients');
 $('business-overview-open-meetings').onclick=()=>openBusinessPage('business-meetings');
 $('business-overview-open-goals').onclick=()=>openBusinessPage('business-goals');
}
function renderBusinessOperations(w){
 const list=$('business-operation-list'),operations=api().searchOperations(w,operationSearch);
 $('business-operation-count').textContent=operations.length+' item'+(operations.length===1?'':'s');
 $('business-operation-search').value=operationSearch;
 $('business-operation-empty').hidden=operations.length>0;
 $('business-operation-empty').textContent=operationSearch?'No procedures or policies match your search.':'No procedures or policies yet. Add your first business knowledge record below.';
 list.innerHTML='';
 operations.forEach(record=>{
  const card=document.createElement('article');card.className='business-operation-card';card.setAttribute('role','listitem');
  const heading=document.createElement('div');heading.className='business-operation-card-heading';
  const title=document.createElement('input');title.type='text';title.maxLength=180;title.value=record.title;title.className='business-operation-title';title.setAttribute('aria-label','Procedure or policy title');
  const remove=button('Delete','Delete '+record.title,()=>{if(confirm('Delete '+record.title+' from Business operations?')){try{apply(api().deleteOperation(w,record.id));}catch(error){$('business-operation-status').textContent=error.message;}}},'workspace-small-action workspace-delete-action');
  heading.append(title,remove);card.append(heading);
  const change=patch=>{try{apply(api().updateOperation(w,record.id,patch));$('business-operation-status').textContent='Business record saved on this device.';}catch(error){$('business-operation-status').textContent=error.message;}};
  title.addEventListener('change',()=>change({title:title.value}));
  const fields=document.createElement('div');fields.className='business-operation-fields';
  const addSelect=(captionText,field,value,options)=>{
   const label=document.createElement('label');label.className='business-operation-field';const caption=document.createElement('span');caption.textContent=captionText;const select=document.createElement('select');select.setAttribute('aria-label',captionText+' for '+record.title);
   options.forEach(([key,name])=>{const option=document.createElement('option');option.value=key;option.textContent=name;select.append(option);});select.value=value;select.addEventListener('change',()=>change({[field]:select.value}));label.append(caption,select);fields.append(label);
  };
  const addInput=(captionText,field,value,type='text')=>{
   const label=document.createElement('label');label.className='business-operation-field';const caption=document.createElement('span');caption.textContent=captionText;const input=document.createElement('input');input.type=type;input.value=value||'';input.setAttribute('aria-label',captionText+' for '+record.title);input.addEventListener('change',()=>change({[field]:input.value}));label.append(caption,input);fields.append(label);
  };
  addSelect('Type','kind',record.kind,[['procedure','Procedure'],['policy','Policy'],['onboarding','Onboarding'],['reference','Reference']]);
  addSelect('Status','status',record.status,[['draft','Draft'],['active','Active'],['review','Needs review'],['retired','Retired']]);
  addInput('Category','category',record.category);
  addInput('Owner or role','owner',record.owner);
  addInput('Review date','reviewDate',record.reviewDate,'date');
  card.append(fields);
  const addArea=(captionText,field,value,rows,max)=>{
   const label=document.createElement('label');label.className='business-operation-field business-operation-area';const caption=document.createElement('span');caption.textContent=captionText;const area=document.createElement('textarea');area.rows=rows;area.maxLength=max;area.value=value||'';area.setAttribute('aria-label',captionText+' for '+record.title);area.addEventListener('change',()=>change({[field]:area.value}));label.append(caption,area);card.append(label);
  };
  addArea('Summary','summary',record.summary,2,4000);
  addArea('Procedure or reference details','steps',record.steps,4,12000);
  list.append(card);
 });
}
function renderWorkspaceHome(selectedWorkspace,visibleWorkspaces){
 const totalPages=visibleWorkspaces.reduce((sum,workspace)=>sum+workspace.pages.length,0);
 const allPages=visibleWorkspaces.flatMap(workspace=>workspace.pages.map(page=>({workspace,page})));
 allPages.sort((a,b)=>Date.parse(b.page.updatedAt||b.page.createdAt||0)-Date.parse(a.page.updatedAt||a.page.createdAt||0));
 const recent=allPages.slice(0,6);
 const metrics=currentContext==='business'?[
  ['Active projects',visibleWorkspaces.reduce((sum,workspace)=>sum+(workspace.projects||[]).filter(project=>project.status!=='completed').length,0)],
  ['Clients and contacts',visibleWorkspaces.reduce((sum,workspace)=>sum+(workspace.clients||[]).length,0)],
  ['Meetings and decisions',visibleWorkspaces.reduce((sum,workspace)=>sum+(workspace.meetings||[]).length,0)],
  ['Business goals',visibleWorkspaces.reduce((sum,workspace)=>sum+(workspace.goals||[]).length,0)]
 ]:[['Personal workspaces',visibleWorkspaces.length],['Pages',totalPages],['Recent pages',recent.length]];
 const metricHost=$('workspace-home-metrics');metricHost.innerHTML='';
 metrics.forEach(([label,value])=>{const card=document.createElement('article');card.className='workspace-home-metric';const name=document.createElement('span');name.textContent=label;const count=document.createElement('strong');count.textContent=String(value);card.append(name,count);metricHost.append(card);});
 $('workspace-home-eyebrow').textContent=currentContext==='business'?'YOUR BUSINESS':'YOUR PERSONAL WORK';
 $('workspace-home-title').textContent=currentContext==='business'?'Good to see you. Here is your business.':'Good to see you. Here is your work.';
 $('workspace-home-description').textContent=currentContext==='business'?'A local overview of your projects, clients, meetings and business goals.':'Your recent pages and personal workspaces, ready when you are.';
 $('workspace-home-open-overview').hidden=currentContext!=='business';
 $('workspace-home-open-projects').hidden=currentContext!=='business';
 $('workspace-home-open-clients').hidden=currentContext!=='business';
 $('workspace-home-open-meetings').hidden=currentContext!=='business';
 $('workspace-home-open-operations').hidden=currentContext!=='business';
 $('workspace-home-open-goals').hidden=currentContext!=='business';
 $('workspace-home-open-resources').hidden=currentContext!=='business';
 const recentHost=$('workspace-home-recent-pages');recentHost.innerHTML='';
 $('workspace-home-recent-empty').hidden=recent.length>0;
 recent.forEach(({workspace,page})=>{
  const item=document.createElement('button');item.type='button';item.className='workspace-home-recent-item';item.setAttribute('role','listitem');
  const title=document.createElement('strong');title.textContent=page.title;
  const meta=document.createElement('span');meta.textContent=workspace.name;item.append(title,meta);
  item.addEventListener('click',()=>{workspaceId=workspace.id;pageId=page.id;homeView=false;search='';$('workspace-page-search').value='';render();});
  recentHost.append(item);
 });
 const workspaceHost=$('workspace-home-workspaces');workspaceHost.innerHTML='';
 $('workspace-home-workspace-count').textContent=visibleWorkspaces.length+' workspace'+(visibleWorkspaces.length===1?'':'s');
 visibleWorkspaces.forEach(workspace=>{
  const item=document.createElement('button');item.type='button';item.className='workspace-home-workspace-item';item.setAttribute('role','listitem');
  const name=document.createElement('strong');name.textContent=workspace.name;
  const meta=document.createElement('span');meta.textContent=workspace.pages.length+' page'+(workspace.pages.length===1?'':'s');
  item.append(name,meta);
  item.addEventListener('click',()=>{workspaceId=workspace.id;pageId=workspace.pages[0]?.id||null;homeView=false;render();});
  workspaceHost.append(item);
 });
}
function render(){draw();arrange();}
function draw(){
 const visible=workspaces.filter(item=>item.type===currentContext);
 let w=current();
 if(!w||w.type!==currentContext){w=visible[0]||null;workspaceId=w?.id||null;pageId=w?.pages[0]?.id||null;}
 const personalButton=$('workspace-context-personal'),businessButton=$('workspace-context-business');
 personalButton.classList.toggle('active',currentContext==='personal');personalButton.setAttribute('aria-pressed',String(currentContext==='personal'));
 businessButton.classList.toggle('active',currentContext==='business');businessButton.setAttribute('aria-pressed',String(currentContext==='business'));
 $('workspace-list-heading').textContent=(currentContext==='business'?'BUSINESS':'PERSONAL')+' WORKSPACES';
 const workList=$('workspace-list');workList.innerHTML='';
 visible.forEach(item=>{const b=document.createElement('button');b.type='button';b.className='workspace-list-item'+(item.id===w?.id?' active':'');b.textContent=item.name;b.onclick=()=>{workspaceId=item.id;homeView=false;pageId=item.pages[0]?.id||null;search='';projectSearch='';projectStatusFilter='';projectPriorityFilter='';clientSearch='';meetingSearch='';operationSearch='';goalSearch='';resourceSearch='';void clearPendingWorkspaceResource();$('workspace-page-search').value='';$('business-project-search').value='';$('business-project-status-filter').value='';$('business-project-priority-filter').value='';$('business-client-search').value='';$('business-meeting-search').value='';$('business-operation-search').value='';$('business-goal-search').value='';$('business-resource-search').value='';render();};workList.append(b);});
 $('workspace-list-empty').hidden=visible.length>0;
 $('workspace-list-empty').textContent=currentContext==='business'?'No business workspaces yet.':'No personal workspaces yet.';
 $('workspace-pages-section').hidden=!w;
 const homeButton=$('workspace-home-button');
 homeButton.hidden=!w;
 homeButton.classList.toggle('active',homeView);
 if(homeView)homeButton.setAttribute('aria-current','page');else homeButton.removeAttribute('aria-current');
 $('workspace-home-panel').hidden=!w||!homeView;
 $('workspace-content').hidden=!w||homeView;
 $('workspace-empty-state').hidden=!!w;
 $('workspace-heading-actions').hidden=homeView;
 if(!w){
  $('workspace-empty-title').textContent=currentContext==='business'?'Set up your business workspace':'Create a personal workspace';
  $('workspace-empty-description').textContent=currentContext==='business'?'Organise projects, clients, meetings, decisions, procedures and business goals on this device.':'Bring personal projects, plans, notes and checklists together on this device.';
  $('workspace-empty-create').textContent=currentContext==='business'?'Create a business workspace':'Create a personal workspace';
  $('workspace-home-button').hidden=true;$('workspace-home-panel').hidden=true;$('workspace-content').hidden=true;
  return;
 }
 if(!w.pages.some(p=>p.id===pageId))pageId=w.pages[0].id;
 $('workspace-context-eyebrow').textContent=currentContext==='business'?'BUSINESS WORKSPACE':'PERSONAL WORKSPACE';
 $('workspace-name-label').textContent=w.name;
 const cacheMatches=nativePageSearchCache&&nativePageSearchCache.workspaceId===w.id&&nativePageSearchCache.query===search;
 const pendingMatches=nativePageSearchPending&&nativePageSearchPending.workspaceId===w.id&&nativePageSearchPending.query===search;
 const pages=cacheMatches?api().searchPages(w,search,nativePageSearchCache.pageIds):(pendingMatches?[]:api().searchPages(w,search));
 const pageList=$('workspace-page-list');pageList.innerHTML='';
 const rows=search?pages.map(page=>({page,depth:0,kids:0})):window.BrightdeskWorkspaceLinks.pageTree(w.pages,closedPages);
 rows.forEach(({page:p,depth,kids})=>{const b=document.createElement('button');b.type='button';b.className='workspace-page-item'+(!homeView&&p.id===pageId?' active':'');b.textContent=p.title;b.dataset.pageId=p.id;b.dataset.kids=kids;b.style.setProperty('--depth',Math.min(depth,6));b.onclick=()=>{pageId=p.id;homeView=false;render();};pageList.append(b);});
 if(homeView){
  $('workspace-context-eyebrow').textContent=currentContext==='business'?'BUSINESS WORKSPACE':'PERSONAL WORKSPACE';
  $('workspace-page-title').textContent='Home';
  $('workspace-name-label').textContent=currentContext==='business'?'Your business at a glance':'Your personal workspace at a glance';
  $('workspace-page-search-results').hidden=true;
  for(const id of ['business-projects-panel','business-clients-panel','business-meetings-panel','business-overview-panel','business-operations-panel','business-goals-panel','business-resources-panel'])$(id).hidden=true;
  $('workspace-block-list').hidden=true;$('workspace-add-block').hidden=true;
  renderWorkspaceHome(w,visible);
  return;
 }
 const p=page();$('workspace-page-title').textContent=p.title;
 const fontStack=workspaceTypography.fontFamilyStack(p.fontFamily);
 $('workspace-page-title').style.fontFamily=fontStack;
 const pageFontSelect=$('workspace-page-font');workspaceTypography.showFont(pageFontSelect,p.fontFamily);
 const showBusinessProjects=w.type==='business'&&p.kind==='business-projects';
 const showBusinessClients=w.type==='business'&&p.kind==='business-clients';
 const showBusinessMeetings=w.type==='business'&&p.kind==='business-meetings';
 const showBusinessOverview=w.type==='business'&&p.kind==='business-overview';
 const showBusinessOperations=w.type==='business'&&p.kind==='business-operations';
 const showBusinessGoals=w.type==='business'&&p.kind==='business-goals';
 const showBusinessResources=w.type==='business'&&p.kind==='business-resources';
 $('business-projects-panel').hidden=!showBusinessProjects;
 $('business-clients-panel').hidden=!showBusinessClients;
 $('business-meetings-panel').hidden=!showBusinessMeetings;
 $('business-overview-panel').hidden=!showBusinessOverview;
 $('business-operations-panel').hidden=!showBusinessOperations;
 $('business-goals-panel').hidden=!showBusinessGoals;
 $('business-resources-panel').hidden=!showBusinessResources;
 $('workspace-block-list').hidden=showBusinessProjects||showBusinessClients||showBusinessMeetings||showBusinessOverview||showBusinessOperations||showBusinessGoals||showBusinessResources;
 $('workspace-add-block').hidden=showBusinessProjects||showBusinessClients||showBusinessMeetings||showBusinessOverview||showBusinessOperations||showBusinessGoals||showBusinessResources;
 if(showBusinessProjects)renderBusinessProjects(w);
 if(showBusinessClients)renderBusinessClients(w);
 if(showBusinessMeetings)renderBusinessMeetings(w);
 if(showBusinessOverview)renderBusinessOverview(w);
 if(showBusinessOperations)renderBusinessOperations(w);
 if(showBusinessGoals)renderBusinessGoals(w);
 if(showBusinessResources)renderBusinessResources(w);
 $('workspace-page-search-results').hidden=!search;$('workspace-page-search-results').textContent=search?(pendingMatches?'Searching local pages…':pages.length+' matching page(s)'):'';
 const host=$('workspace-block-list');host.innerHTML='';window.BrightdeskDocumentText.paint(host,{...p,fontFamily:workspaceTypography.getPageFontFamily(p)});
 // The menus in the ribbon show the same font and size, in every language.
 window.BrightdeskDocumentText.showChoice(document.querySelector('#toolbar select[data-font-menu="font"]'), workspaceTypography.getPageFontFamily(p));
 window.BrightdeskDocumentText.showChoice(document.querySelector('#toolbar select[data-font-menu="size"]'), p.fontSize);
 window.BrightdeskDocumentText.showChoice($('workspace-page-size'),p.fontSize);
 p.blocks.forEach(block=>{
  const card=document.createElement('article');card.className='workspace-block workspace-block-'+block.type;card.dataset.blockId=block.id;
  const tools=document.createElement('div');tools.className='workspace-block-tools';tools.append(button('↑','Move block up',()=>{try{apply(api().moveBlock(current(),p.id,block.id,'up'));}catch(e){status(e.message);}}),button('↓','Move block down',()=>{try{apply(api().moveBlock(current(),p.id,block.id,'down'));}catch(e){status(e.message);}}),button('×','Delete block',()=>{if(confirm('Delete this content block?'))apply(api().deleteBlock(current(),p.id,block.id));},'workspace-small-action workspace-delete-action'));card.append(tools);
  if(block.type==='table')card.append(window.BrightdeskWorkspaceTable.draw(block,()=>window.BrightdeskWorkspaceUI));
  else if(block.type==='contents')card.append(window.BrightdeskWorkspaceLooks.drawContents());
  else if(block.type==='picture')card.append(window.BrightdeskWorkspacePictures.draw(block,patch=>{try{apply(api().updateBlock(current(),p.id,block.id,patch));}catch(e){status(e.message);}}));
  else if(window.BrightdeskWorkspaceParts.TYPES.includes(block.type))card.append(window.BrightdeskWorkspaceComponents.draw(block,()=>window.BrightdeskWorkspaceUI));
  else if(block.type==='divider'){const line=document.createElement('hr');card.append(line);}
  else if(block.type==='checklist'){
   const title=document.createElement('b');title.textContent='Checklist';card.append(title);
   block.items.forEach(item=>{const row=document.createElement('div');row.className='workspace-check-item';const check=document.createElement('input');check.type='checkbox';check.checked=item.checked;check.setAttribute('aria-label','Mark '+item.text+' complete');check.addEventListener('change',()=>apply(api().toggleChecklistItem(current(),p.id,block.id,item.id,check.checked)));const input=document.createElement('input');input.type='text';input.value=item.text;input.setAttribute('aria-label','Checklist item');input.className='workspace-check-text'+(item.checked?' completed':'');input.addEventListener('change',()=>{try{apply(api().updateChecklistItem(current(),p.id,block.id,item.id,{text:input.value}));}catch(e){status(e.message);}});row.append(check,input,button('×','Remove checklist item',()=>apply(api().deleteChecklistItem(current(),p.id,block.id,item.id)),'workspace-small-action workspace-delete-action'));card.append(row);});
   const form=document.createElement('form');form.className='workspace-check-add';const input=document.createElement('input');input.placeholder='Add a checklist item';input.setAttribute('aria-label','New checklist item');input.required=true;const add=document.createElement('button');add.type='submit';add.textContent='Add item';add.className='secondary';form.append(input,add);form.addEventListener('submit',e=>{e.preventDefault();try{apply(api().addChecklistItem(current(),p.id,block.id,input.value));}catch(err){status(err.message);}});card.append(form);
  }else{
   const input=document.createElement(block.type==='heading'?'input':'textarea');if(input.tagName==='INPUT')input.type='text';input.value=block.content;input.setAttribute('aria-label',block.type==='heading'?'Heading content':'Text content');input.className='workspace-block-content';if(block.type!=='heading')input.rows=block.type==='callout'?3:2;input.addEventListener('change',()=>{try{apply(api().updateBlock(current(),p.id,block.id,{content:input.value}));}catch(e){status(e.message);}});card.append(input);
  }
  host.append(card);
 });
 $('workspace-block-content').hidden=['checklist','divider'].includes($('workspace-block-type').value);
}
function setContext(type){currentContext=type;const next=workspaces.find(item=>item.type===type)||null;workspaceId=next?.id||null;pageId=next?.pages[0]?.id||null;homeView=true;search='';projectSearch='';projectStatusFilter='';projectPriorityFilter='';clientSearch='';meetingSearch='';operationSearch='';goalSearch='';resourceSearch='';void clearPendingWorkspaceResource();$('workspace-page-search').value='';$('business-project-search').value='';$('business-project-status-filter').value='';$('business-project-priority-filter').value='';$('business-client-search').value='';$('business-meeting-search').value='';$('business-operation-search').value='';$('business-goal-search').value='';$('business-resource-search').value='';$('workspace-create-form').hidden=true;render();}
function openWorkspaceCreate(type=currentContext){currentContext=type;$('workspace-create-type').value=type;$('workspace-create-form').hidden=false;$('workspace-create-name').focus();render();}
$('business-project-create-form').addEventListener('submit',e=>{e.preventDefault();const w=current();if(!w||w.type!=='business')return;try{const next=api().createProject(w,{title:$('business-project-title').value,description:$('business-project-description').value,status:$('business-project-status-input').value,priority:$('business-project-priority-input').value,dueDate:$('business-project-due-date').value});$('business-project-create-form').reset();projectSearch='';projectStatusFilter='';projectPriorityFilter='';$('business-project-search').value='';$('business-project-status-filter').value='';$('business-project-priority-filter').value='';$('business-project-status').textContent='Project created and saved on this device.';apply(next);}catch(error){$('business-project-status').textContent=error.message;}});
$('business-project-search').addEventListener('input',e=>{projectSearch=e.target.value;const w=current();if(w&&w.type==='business')renderBusinessProjects(w);});
$('business-project-status-filter').addEventListener('change',e=>{projectStatusFilter=e.target.value;const w=current();if(w&&w.type==='business')renderBusinessProjects(w);});
$('business-project-priority-filter').addEventListener('change',e=>{projectPriorityFilter=e.target.value;const w=current();if(w&&w.type==='business')renderBusinessProjects(w);});
$('business-client-create-form').addEventListener('submit',e=>{e.preventDefault();const w=current();if(!w||w.type!=='business')return;try{const projectIds=[...$('business-client-projects-input').selectedOptions].map(option=>option.value);const next=api().createClient(w,{name:$('business-client-name-input').value,contactName:$('business-client-contact-input').value,email:$('business-client-email-input').value,phone:$('business-client-phone-input').value,notes:$('business-client-notes-input').value,projectIds});$('business-client-create-form').reset();clientSearch='';$('business-client-search').value='';$('business-client-status').textContent='Client saved on this device.';apply(next);}catch(error){$('business-client-status').textContent=error.message;}});
$('business-client-search').addEventListener('input',e=>{clientSearch=e.target.value;const w=current();if(w&&w.type==='business')renderBusinessClients(w);});
$('business-meeting-create-form').addEventListener('submit',e=>{e.preventDefault();const w=current();if(!w||w.type!=='business')return;try{const next=api().createMeeting(w,{kind:$('business-meeting-kind-input').value,title:$('business-meeting-title-input').value,date:$('business-meeting-date-input').value,attendees:$('business-meeting-attendees-input').value,agenda:$('business-meeting-agenda-input').value,notes:$('business-meeting-notes-input').value,decision:$('business-meeting-decision-input').value,actions:$('business-meeting-actions-input').value});$('business-meeting-create-form').reset();meetingSearch='';$('business-meeting-search').value='';$('business-meeting-status').textContent='Meeting or decision saved on this device.';apply(next);}catch(error){$('business-meeting-status').textContent=error.message;}});
$('business-meeting-search').addEventListener('input',e=>{meetingSearch=e.target.value;const w=current();if(w&&w.type==='business')renderBusinessMeetings(w);});
$('business-operation-create-form').addEventListener('submit',e=>{e.preventDefault();const w=current();if(!w||w.type!=='business')return;try{const next=api().createOperation(w,{kind:$('business-operation-kind-input').value,status:$('business-operation-status-input').value,title:$('business-operation-title-input').value,category:$('business-operation-category-input').value,owner:$('business-operation-owner-input').value,reviewDate:$('business-operation-review-date-input').value,summary:$('business-operation-summary-input').value,steps:$('business-operation-steps-input').value});$('business-operation-create-form').reset();operationSearch='';$('business-operation-search').value='';$('business-operation-status').textContent='Business procedure or policy saved on this device.';apply(next);}catch(error){$('business-operation-status').textContent=error.message;}});
$('business-operation-search').addEventListener('input',e=>{operationSearch=e.target.value;const w=current();if(w&&w.type==='business')renderBusinessOperations(w);});
$('business-goal-create-form').addEventListener('submit',e=>{e.preventDefault();const w=current();if(!w||w.type!=='business')return;try{const next=api().createGoal(w,{title:$('business-goal-title-input').value,description:$('business-goal-description-input').value,category:$('business-goal-category-input').value,status:$('business-goal-status-input').value,progress:Number($('business-goal-progress-input').value),targetDate:$('business-goal-target-date-input').value,successMeasure:$('business-goal-success-input').value});$('business-goal-create-form').reset();goalSearch='';$('business-goal-search').value='';$('business-goal-status').textContent='Business goal saved on this device.';apply(next);}catch(error){$('business-goal-status').textContent=error.message;}});
$('business-goal-search').addEventListener('input',e=>{goalSearch=e.target.value;const w=current();if(w&&w.type==='business')renderBusinessGoals(w);});
$('business-resource-select-file').addEventListener('click',async()=>{
 try{
  if(selectedWorkspaceResource)await clearPendingWorkspaceResource();
  const selected=await window.brightdesk.chooseWorkspaceResource();
  if(!selected)return;
  selectedWorkspaceResource=selected;
  $('business-resource-picked-file').textContent=selected.name+' · '+formatResourceSize(selected.size);
  $('business-resource-title-input').value=selected.name.replace(/\.[^.]+$/,'');
  $('business-resource-submit').disabled=false;
  $('business-resource-clear-file').hidden=false;
 }catch(error){$('business-resource-status').textContent=error.message;}
});
$('business-resource-clear-file').addEventListener('click',()=>{void clearPendingWorkspaceResource();});
$('business-resource-create-form').addEventListener('submit',e=>{e.preventDefault();const w=current(),selected=selectedWorkspaceResource;if(!w||w.type!=='business')return;if(!selected){$('business-resource-status').textContent='Choose a local file first.';return;}try{const projectIds=[...$('business-resource-projects-input').selectedOptions].map(option=>option.value);const next=api().createResource(w,{id:selected.id,title:$('business-resource-title-input').value,fileName:selected.name,extension:selected.extension,size:selected.size,modifiedAt:selected.modifiedAt,category:$('business-resource-category-input').value,description:$('business-resource-description-input').value,projectIds});selectedWorkspaceResource=null;$('business-resource-create-form').reset();$('business-resource-picked-file').textContent='No file selected.';$('business-resource-submit').disabled=true;$('business-resource-clear-file').hidden=true;resourceSearch='';$('business-resource-search').value='';$('business-resource-status').textContent='Local resource reference saved.';apply(next);}catch(error){$('business-resource-status').textContent=error.message;}});
$('business-resource-search').addEventListener('input',e=>{resourceSearch=e.target.value;const w=current();if(w&&w.type==='business')renderBusinessResources(w);});





$('workspace-create-form').addEventListener('submit',e=>{e.preventDefault();try{const type=$('workspace-create-type').value;const w=api().createWorkspace({name:$('workspace-create-name').value,type});workspaces.push(w);currentContext=type;workspaceId=w.id;pageId=w.pages[0].id;homeView=false;search='';projectSearch='';projectStatusFilter='';projectPriorityFilter='';clientSearch='';meetingSearch='';operationSearch='';goalSearch='';resourceSearch='';void clearPendingWorkspaceResource();$('workspace-page-search').value='';$('business-project-search').value='';$('business-project-status-filter').value='';$('business-project-priority-filter').value='';$('business-client-search').value='';$('business-meeting-search').value='';$('business-operation-search').value='';$('business-goal-search').value='';$('business-resource-search').value='';$('workspace-create-form').reset();$('workspace-create-form').hidden=true;save();render();}catch(err){status(err.message);}});
$('workspace-add').addEventListener('click',()=>{if($('workspace-create-form').hidden)openWorkspaceCreate(currentContext);else $('workspace-create-form').hidden=true;});
$('workspace-context-personal').addEventListener('click',()=>setContext('personal'));
$('workspace-context-business').addEventListener('click',()=>setContext('business'));
$('workspace-home-button').addEventListener('click',()=>{homeView=true;search='';$('workspace-page-search').value='';render();});
$('workspace-home-new-page').addEventListener('click',()=>$('workspace-add-page').click());
$('workspace-home-new-workspace').addEventListener('click',()=>$('workspace-add').click());
$('workspace-home-open-overview').addEventListener('click',()=>openBusinessPage('business-overview'));
$('workspace-home-open-projects').addEventListener('click',()=>openBusinessPage('business-projects'));
$('workspace-home-open-clients').addEventListener('click',()=>openBusinessPage('business-clients'));
$('workspace-home-open-meetings').addEventListener('click',()=>openBusinessPage('business-meetings'));
$('workspace-home-open-operations').addEventListener('click',()=>openBusinessPage('business-operations'));
$('workspace-home-open-goals').addEventListener('click',()=>openBusinessPage('business-goals'));
$('workspace-home-open-resources').addEventListener('click',()=>openBusinessPage('business-resources'));
$('workspace-home-backup-button').addEventListener('click',()=>{void saveWorkspaceBackup();});
$('workspace-home-restore-button').addEventListener('click',()=>{void restoreWorkspaceBackup();});
$('workspace-empty-create').addEventListener('click',()=>openWorkspaceCreate(currentContext));
// Opening a page also opens the pages that hold it, so it can be seen at the side.
function openPage(id){
 const w=current();if(!w?.pages.some(p=>p.id===id))return;
 window.BrightdeskWorkspaceLinks.pathTo(w.pages,id).forEach(p=>closedPages.delete(p.id));
 pageId=id;homeView=false;search='';$('workspace-page-search').value='';render();
}
function togglePage(id){if(!closedPages.delete(id))closedPages.add(id);render();}
function newPage(parentId=''){
 $('workspace-add-page').click();
 $('workspace-page-parent').value=parentId;
}
$('workspace-add-page').addEventListener('click',()=>{
 const w=current();if(!w)return;
 if(typeof workspacePageDialog.showModal!=='function'){status('This desktop runtime does not support the page dialog.');return;}
 lastSuggestedPageTitle='New page';workspacePageTitleInput.value=lastSuggestedPageTitle;templateSelect.value='blank';
 $('workspace-page-parent').replaceChildren(new Option('No other page',''),...window.BrightdeskWorkspaceLinks.pageTree(current().pages).map(({page:p,depth})=>new Option('\u2003'.repeat(depth)+p.title,p.id)));
 $('workspace-page-error').textContent='';workspacePageDialog.showModal();workspacePageTitleInput.focus();
});
templateSelect.addEventListener('change',()=>{
 const suggested=workspacePageTemplateTitles[templateSelect.value]||'New page';
 if(!workspacePageTitleInput.value.trim()||workspacePageTitleInput.value===lastSuggestedPageTitle)workspacePageTitleInput.value=suggested;
 lastSuggestedPageTitle=suggested;
});
$('workspace-page-cancel').addEventListener('click',()=>workspacePageDialog.close());
$('workspace-page-pictures').addEventListener('click',()=>{workspacePageDialog.close();window.BrightdeskFrame.openNew();});
$('workspace-page-form').addEventListener('submit',event=>{
 event.preventDefault();const w=current();if(!w)return;
 try{
  const previousWorkspaces=workspaces.slice(),previousPageId=pageId,previousHomeView=homeView;
  const next=api().addPage(w,{title:workspacePageTitleInput.value,template: templateSelect.value,parentId:$('workspace-page-parent').value});
  closedPages.delete($('workspace-page-parent').value);
  const workspaceIndex=workspaces.findIndex(item=>item.id===w.id);
  if(workspaceIndex<0)throw new Error('The selected workspace is no longer available.');
  workspaces[workspaceIndex]=next;pageId=next.pages[next.pages.length-1].id;homeView=false;
  if(!save()){
   workspaces=previousWorkspaces;pageId=previousPageId;homeView=previousHomeView;
   render();$('workspace-page-error').textContent='Page could not be saved. Your existing workspace was kept unchanged.';
   return;
  }
  search='';$('workspace-page-search').value='';
  workspacePageDialog.close();render();status('Page created and saved on this device.');
 }catch(error){$('workspace-page-error').textContent=error.message;}
});

$('workspace-delete-page').addEventListener('click',()=>{const w=current(),p=page();const kept=w.pages.some(item=>item.parentId===p.id)?' The pages inside it are kept.':'';if(!confirm('Delete the '+p.title+' page and all its content?'+kept))return;try{const next=api().deletePage(w,p.id);pageId=p.parentId||next.pages[0].id;apply(next);}catch(e){status(e.message);}});
function openWorkspaceRename(mode){
 const w=current();if(!w)return;
 workspaceRenameMode=mode;
 if(mode==='page'){
  const p=page();if(!p)return;
  workspaceRenameTargetId=p.id;workspaceRenameHeading.textContent='Rename page';
  workspaceRenameDescription.textContent='Choose a clear name for this page. Your change is saved on this device.';
  workspaceRenameTitleInput.value=p.title;
 }else{
  workspaceRenameTargetId=w.id;workspaceRenameHeading.textContent='Rename workspace';
  workspaceRenameDescription.textContent='Choose a clear name for this workspace. Your pages and business records will stay in place.';
  workspaceRenameTitleInput.value=w.name;
 }
 if(typeof workspaceRenameDialog.showModal!=='function'){status('This desktop runtime does not support the rename dialog.');return;}
 $('workspace-rename-error').textContent='';workspaceRenameDialog.showModal();workspaceRenameTitleInput.focus();workspaceRenameTitleInput.select();
}
$('workspace-rename-page').addEventListener('click',()=>openWorkspaceRename('page'));
$('workspace-rename').addEventListener('click',()=>openWorkspaceRename('workspace'));
$('workspace-rename-cancel').addEventListener('click',()=>workspaceRenameDialog.close());
workspaceRenameForm.addEventListener('submit',event=>{
 event.preventDefault();const w=current();if(!w||!workspaceRenameTargetId)return;
 try{
  const next=workspaceRenameMode==='page'
   ? api().renamePage(w,workspaceRenameTargetId,workspaceRenameTitleInput.value)
   : api().renameWorkspace(w,workspaceRenameTitleInput.value);
  if(apply(next)){
   workspaceRenameDialog.close();
   status(workspaceRenameMode==='page'?'Page renamed and saved on this device.':'Workspace renamed and saved on this device.');
  }else $('workspace-rename-error').textContent=$('workspace-status').textContent;
 }catch(error){$('workspace-rename-error').textContent=error.message;}
});

$('workspace-delete').addEventListener('click',()=>{const w=current();if(!confirm('Delete the '+w.name+' workspace and all its pages?'))return;try{void clearPendingWorkspaceResource();const removedResourceIds=(w.resources||[]).map(resource=>resource.id);workspaces=api().deleteWorkspace(workspaces,w.id);const next=workspaces.find(item=>item.type===currentContext)||null;workspaceId=next?.id||null;pageId=next?.pages[0]?.id||null;homeView=true;search='';projectSearch='';projectStatusFilter='';projectPriorityFilter='';clientSearch='';meetingSearch='';operationSearch='';goalSearch='';resourceSearch='';$('workspace-page-search').value='';$('business-project-search').value='';$('business-project-status-filter').value='';$('business-project-priority-filter').value='';$('business-client-search').value='';$('business-meeting-search').value='';$('business-operation-search').value='';$('business-goal-search').value='';$('business-resource-search').value='';save();for(const resourceId of removedResourceIds){if(!workspaces.some(item=>(item.resources||[]).some(resource=>resource.id===resourceId))){void window.brightdesk.removeWorkspaceResource(resourceId).catch(()=>{});}}render();}catch(e){status(e.message);}});
function setBackupStatus(message){
 $('workspace-home-backup-status').textContent=message;
}
async function saveWorkspaceBackup(){
 const button=$('workspace-home-backup-button');button.disabled=true;setBackupStatus('Preparing your local backup…');
 try{
  const result=await window.brightdesk.saveWorkspaceBackup(await window.BrightdeskWorkspacePictures.withData(workspaces));
  if(result?.canceled){setBackupStatus('Backup cancelled.');return;}
  setBackupStatus('Backup saved: '+(result?.fileName||'Brightdesk Workspace backup')+'. Keep this file somewhere safe.');
 }catch(error){setBackupStatus('Backup could not be saved: '+error.message);}
 finally{button.disabled=false;}
}
async function restoreWorkspaceBackup(){
 const button=$('workspace-home-restore-button');button.disabled=true;setBackupStatus('Opening a local backup…');
 try{
  const backup=await window.brightdesk.openWorkspaceBackup();
  if(!backup){setBackupStatus('Restore cancelled.');return;}
  const count=backup.workspaces.length;
  const message='Restore '+count+' workspace'+(count===1?'':'s')+' as additional copies? Your existing workspaces will stay unchanged. The backup does not contain original linked files; on another device, select those files again.';
  if(!confirm(message)){setBackupStatus('Restore cancelled.');return;}
  const restored=window.BrightdeskWorkspaceBackup.restoreAsCopies(workspaces,backup.workspaces);
  await window.BrightdeskWorkspacePictures.takeIn(restored.slice(workspaces.length));
  const added=restored.length-workspaces.length;
  const previousWorkspaces=workspaces,previousContext=currentContext;workspaces=restored;currentContext=backup.workspaces[0]?.type||currentContext;
  workspaceId=null;pageId=null;homeView=true;search='';projectSearch='';projectStatusFilter='';projectPriorityFilter='';
  clientSearch='';meetingSearch='';operationSearch='';goalSearch='';resourceSearch='';
  $('workspace-page-search').value='';$('business-project-search').value='';$('business-project-status-filter').value='';
  $('business-project-priority-filter').value='';$('business-client-search').value='';$('business-meeting-search').value='';
  $('business-operation-search').value='';$('business-goal-search').value='';$('business-resource-search').value='';
  if(!save()){workspaces=previousWorkspaces;currentContext=previousContext;render();throw new Error('The restored workspaces could not be saved. Your existing data has been kept.');}
  render();
  setBackupStatus('Restored '+added+' workspace'+(added===1?'':'s')+' as additional copies. Existing workspaces were kept.');
 }catch(error){setBackupStatus('Backup could not be restored: '+error.message);}
 finally{button.disabled=false;}
}
function setupPageFontSelector(){
 window.BrightdeskDocumentText.setupSizeMenu($('workspace-page-size'),11,size=>{
  const w=current(),p=page(),index=w?.pages.findIndex(item=>item.id===p?.id)??-1;
  if(index<0)return;
  w.pages[index]={...p,fontSize:size};
  save();
  render();
 });
 const select=$('workspace-page-font');
 if(!select)return;
 workspaceTypography.FONT_FAMILIES.forEach(family=>{
  const option=document.createElement('option');
  option.value=family;
  option.textContent=['Aptos','Aptos Display','Aptos Mono','Aptos Narrow','Aptos Serif'].includes(family)
   ? family+' (local system only)'
   : family;
  select.append(option);
 });
 select.addEventListener('change',()=>{
  const w=current(),p=page();
  if(!w||!p)return;
  const index=w.pages.findIndex(item=>item.id===p.id);
  if(index<0)return;
  w.pages[index]=workspaceTypography.setPageFontFamily(p,select.value);
  save();
  render();
 });
}
async function runNativeWorkspacePageSearch(token,w,query) {
 const useJavaScriptFallback=()=>{if(token===nativePageSearchToken&&nativePageSearchPending?.workspaceId===w.id){nativePageSearchPending=null;render();}};
 try {
  const engineInfo=await window.brightdesk.getNativeEngineInfo();
  if(token!==nativePageSearchToken||current()?.id!==w.id||search!==nativePageSearchPending?.query)return;
  if(engineInfo?.native!==true||Array.from(query).some(character=>character.charCodeAt(0)>127)||query.length>256){useJavaScriptFallback();return;}
  const candidateTexts=[],candidatePageIds=[];
  let totalBytes=0;
  for(const item of w.pages){
   const fields=api().searchFields(item);
   for(const raw of fields){
    const value=String(raw??'');
    if(Array.from(value).some(character=>character.charCodeAt(0)>127)){useJavaScriptFallback();return;}
    totalBytes+=value.length;
    if(candidateTexts.length>=10_000||totalBytes>8*1024*1024){useJavaScriptFallback();return;}
    candidateTexts.push(value);
    candidatePageIds.push(item.id);
   }
  }
  if(totalBytes<5*1024*1024||candidateTexts.length<100){useJavaScriptFallback();return;}
  const separator=String.fromCharCode(0);
  if(candidateTexts.some(field=>field.includes(separator))){useJavaScriptFallback();return;}
  const packedCandidates=candidateTexts.join(separator);
  if(new TextEncoder().encode(packedCandidates).length>8*1024*1024){useJavaScriptFallback();return;}
  const matches=await window.brightdesk.searchTextMatchesPacked(query.trim(),packedCandidates);
  if(token!==nativePageSearchToken||current()?.id!==w.id||search!==nativePageSearchPending?.query)return;
  const pageIds=[...new Set(matches.map(index=>candidatePageIds[index]).filter(Boolean))];
  nativePageSearchCache={workspaceId:w.id,query:search,pageIds};
  nativePageSearchPending=null;
  render();
 } catch {
  if(token===nativePageSearchToken&&nativePageSearchPending?.workspaceId===w.id){
   nativePageSearchPending=null;
   render();
  }
 }
}
$('workspace-page-search').addEventListener('input',e=>{
 search=e.target.value;
 invalidateNativePageSearch();
 const w=current(),query=search.trim();
 if(!w||!query||w.pages.length<100||Array.from(query).some(character=>character.charCodeAt(0)>127)||query.length>256){render();return;}
 const token=++nativePageSearchToken;
 nativePageSearchPending={workspaceId:w.id,query:search};
 render();
 void runNativeWorkspacePageSearch(token,w,query);
});
$('workspace-block-type').addEventListener('change',()=>$('workspace-block-content').hidden=['checklist','divider'].includes($('workspace-block-type').value));
$('workspace-add-block').addEventListener('submit',e=>{e.preventDefault();const w=current(),p=page(),type=$('workspace-block-type').value;try{apply(api().addBlock(w,p.id,{type,content:$('workspace-block-content').value,items:[]}));$('workspace-block-content').value='';}catch(err){status(err.message);}});
window.BrightdeskWorkspaceUI={render,write,page,workspace:current,openPage,togglePage,newPage,quiet,change:action=>{try{apply(action(api(),current(),page().id));return true;}catch(e){status(e.message);return false;}},read:()=>JSON.stringify(workspaces),restore:text=>{workspaces=JSON.parse(text);render();}};
setupPageFontSelector();
load();
})();
