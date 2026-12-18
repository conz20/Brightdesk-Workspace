(() => {
'use strict';
const workspaceService = typeof module !== 'undefined' && module.exports
 ? require('./workspace-service')
 : globalThis.BrightdeskWorkspaceService;
const MAX_WORKSPACE_BACKUP_BYTES=20*1024*1024;
const FORMAT='brightdesk-workspace-backup';
const PRODUCT='Brightdesk Workspace';
const SCHEMA_VERSION=1;
const BLOCK_TYPES=new Set(['paragraph','heading','bullet','callout','divider','checklist']);
const PAGE_TEMPLATE_IDS=new Set(['blank','project-brief','meeting-notes','decision-record','procedure','personal-plan']);
const RESOURCE_EXTENSIONS=new Set(['.docx','.xlsx','.xlsm','.csv','.tsv','.pptx','.txt','.md','.pdf','.png','.jpg','.jpeg','.webp','.gif','.mp3','.wav','.m4a','.mp4','.mov']);
const RESOURCE_ID_PATTERN=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const NOTE='Workspace records and safe resource-reference details are included. Original files are not copied into a Workspace backup. If you restore on another device, select the original files again in Business Resources.';
function byteLength(value){return new TextEncoder().encode(value).length;}
function text(value,label,max=4000,required=false){
 if(value===undefined||value===null){if(required)throw new Error(label+' is required.');return '';}
 if(typeof value!=='string')throw new Error(label+' must be text.');
 const result=required?value.trim():value;
 if(required&&!result)throw new Error(label+' is required.');
 if(result.length>max)throw new Error(label+' is too long.');
 return result;
}
function recordId(value,label){
 if(typeof value!=='string'||!value.trim()||value.length>200)throw new Error(label+' has an invalid identifier.');
 return value;
}
function safeDate(value,label='Date'){
 const result=text(value,label,40);
 if(result&&!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/.test(result))throw new Error(label+' has an invalid date format.');
 if(result&&Number.isNaN(Date.parse(result)))throw new Error(label+' is not a valid date.');
 return result;
}
function uniqueIds(records,label){
 const ids=new Set();
 for(const record of records){if(ids.has(record.id))throw new Error('A backup contains duplicate '+label+' identifiers.');ids.add(record.id);}
}
function list(source,key,label,normalise){
 const input=source[key]??[];
 if(!Array.isArray(input))throw new Error(label+' must be a list.');
 const output=input.map(normalise);
 uniqueIds(output,label);
 return output;
}
function safePage(page,index){
 if(!page||typeof page!=='object'||Array.isArray(page))throw new Error('A backup contains an invalid page.');
 const id=recordId(page.id,'Page'),title=text(page.title,'Page title',180,true);
 const blocks=list(page,'blocks','block',block=>{
  if(!block||typeof block!=='object'||Array.isArray(block))throw new Error('A backup contains an invalid content block.');
  const blockId=recordId(block.id,'Content block');
  if(!BLOCK_TYPES.has(block.type))throw new Error('A backup contains an unsupported content block.');
  const items=list(block,'items','checklist item',item=>{
   if(!item||typeof item!=='object'||Array.isArray(item))throw new Error('A backup contains an invalid checklist item.');
   return{id:recordId(item.id,'Checklist item'),text:text(item.text,'Checklist item',500,true),checked:item.checked===true};
  });
  return{id:blockId,type:block.type,content:text(block.content,'Block content',10000),items};
 });
 const pageOut={id,title,blocks,createdAt:safeDate(page.createdAt,'Page created date'),updatedAt:safeDate(page.updatedAt,'Page updated date')};
 if(typeof page.kind==='string'&&page.kind.length<=80)pageOut.kind=page.kind;
 if(typeof page.fontFamily==='string'&&/^[a-z0-9 _-]{1,80}$/i.test(page.fontFamily))pageOut.fontFamily=page.fontFamily;
 if(page.template!==undefined){if(typeof page.template!=='string'||!PAGE_TEMPLATE_IDS.has(page.template))throw new Error('A backup contains an unsupported page template.');pageOut.template=page.template;}
 return pageOut;
}
function safeWorkspace(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('A backup contains an invalid workspace.');
 const migrated=workspaceService.migrateWorkspaces([input]);
 if(migrated.length!==1)throw new Error('A backup contains an incomplete workspace.');
 const source=migrated[0];
 const sourcePages=Array.isArray(input.pages)?input.pages:[];
 if(source.pages.length<sourcePages.length||source.pages.length>sourcePages.length+1||source.pages.length>sourcePages.length&&!(source.type==='business'&&!sourcePages.some(page=>page.title==='Resources')&&source.pages.some(page=>page.title==='Resources')))throw new Error('A backup contains an invalid page list.');
 for(const key of ['projects','clients','meetings','operations','goals','resources']){if(input[key]!==undefined&&!Array.isArray(input[key]))throw new Error('A backup contains an invalid '+key+' list.');if(Array.isArray(input[key])&&source[key].length!==input[key].length)throw new Error('A backup contains invalid '+key+' records.');}
 const pages=source.pages.map(safePage);
 uniqueIds(pages,'page');
 const projects=list(source,'projects','project',item=>{
  if(!item||typeof item!=='object'||Array.isArray(item))throw new Error('A backup contains an invalid project.');
  return{id:recordId(item.id,'Project'),title:text(item.title,'Project title',160,true),description:text(item.description,'Project description',4000),status:text(item.status,'Project status',40),priority:text(item.priority,'Project priority',20),dueDate:safeDate(item.dueDate,'Project due date'),createdAt:safeDate(item.createdAt,'Project created date'),updatedAt:safeDate(item.updatedAt,'Project updated date')};
 });
 const clients=list(source,'clients','client',item=>{
  if(!item||typeof item!=='object'||Array.isArray(item))throw new Error('A backup contains an invalid client.');
  return{id:recordId(item.id,'Client'),name:text(item.name,'Client name',160,true),contactName:text(item.contactName,'Contact name',160),email:text(item.email,'Contact email',254),phone:text(item.phone,'Contact phone',80),notes:text(item.notes,'Client notes',4000),projectIds:Array.isArray(item.projectIds)?item.projectIds.filter(id=>projects.some(project=>project.id===id)):[],createdAt:safeDate(item.createdAt,'Client created date'),updatedAt:safeDate(item.updatedAt,'Client updated date')};
 });
 const meetings=list(source,'meetings','meeting or decision',item=>{
  if(!item||typeof item!=='object'||Array.isArray(item))throw new Error('A backup contains an invalid meeting or decision.');
  return{id:recordId(item.id,'Meeting or decision'),kind:text(item.kind,'Meeting type',20),title:text(item.title,'Meeting title',160,true),date:safeDate(item.date,'Meeting date'),attendees:text(item.attendees,'Attendees',2000),agenda:text(item.agenda,'Meeting agenda',4000),notes:text(item.notes,'Meeting notes',8000),decision:text(item.decision,'Decision',4000),actions:text(item.actions,'Follow-up actions',4000),createdAt:safeDate(item.createdAt,'Meeting created date'),updatedAt:safeDate(item.updatedAt,'Meeting updated date')};
 });
 const operations=list(source,'operations','operation',item=>{
  if(!item||typeof item!=='object'||Array.isArray(item))throw new Error('A backup contains an invalid operation.');
  return{id:recordId(item.id,'Operation'),kind:text(item.kind,'Operation type',30),status:text(item.status,'Operation status',30),title:text(item.title,'Operation title',180,true),category:text(item.category,'Operation category',100),owner:text(item.owner,'Operation owner',160),summary:text(item.summary,'Operation summary',4000),steps:text(item.steps,'Operation details',12000),reviewDate:safeDate(item.reviewDate,'Operation review date'),createdAt:safeDate(item.createdAt,'Operation created date'),updatedAt:safeDate(item.updatedAt,'Operation updated date')};
 });
 const goals=list(source,'goals','goal',item=>{
  if(!item||typeof item!=='object'||Array.isArray(item))throw new Error('A backup contains an invalid goal.');
  const progress=Number(item.progress);
  if(!Number.isInteger(progress)||progress<0||progress>100)throw new Error('A backup contains an invalid goal progress value.');
  return{id:recordId(item.id,'Goal'),title:text(item.title,'Goal title',180,true),description:text(item.description,'Goal description',4000),category:text(item.category,'Goal category',100),status:text(item.status,'Goal status',30),progress,targetDate:safeDate(item.targetDate,'Goal target date'),successMeasure:text(item.successMeasure,'Goal success measure',2000),createdAt:safeDate(item.createdAt,'Goal created date'),updatedAt:safeDate(item.updatedAt,'Goal updated date')};
 });
 const resourceSource=Array.isArray(input.resources)?input.resources:[];
 if(resourceSource.length!==source.resources.length)throw new Error('A backup contains an invalid local file reference.');
 const resources=list(source,'resources','resource',item=>{
  if(!item||typeof item!=='object'||Array.isArray(item)||!RESOURCE_ID_PATTERN.test(item.id||''))throw new Error('A backup contains an invalid local resource identifier.');
  const extension=text(item.extension,'Resource extension',10).toLowerCase();
  const fileName=text(item.fileName,'Resource file name',255,true);
  if(!RESOURCE_EXTENSIONS.has(extension)||fileName.includes('/')||fileName.includes(String.fromCharCode(92))||Array.from(fileName).some(ch=>ch.charCodeAt(0)<32)||!fileName.toLowerCase().endsWith(extension))throw new Error('A backup contains an unsafe local resource reference.');
  const size=Number(item.size);
  if(!Number.isSafeInteger(size)||size<0||size>100*1024*1024)throw new Error('A backup contains an invalid resource size.');
  return{id:recordId(item.id,'Resource'),title:text(item.title,'Resource title',180,true),fileName,extension,size,modifiedAt:safeDate(item.modifiedAt,'Resource modified date'),category:text(item.category,'Resource category',100),description:text(item.description,'Resource description',2000),projectIds:Array.isArray(item.projectIds)?item.projectIds.filter(id=>projects.some(project=>project.id===id)):[],createdAt:safeDate(item.createdAt,'Resource created date'),updatedAt:safeDate(item.updatedAt,'Resource updated date')};
 });
 uniqueIds(resources,'resource');
 const type=source.type==='business'?'business':'personal';
 return{
  id:recordId(source.id,'Workspace'),
  name:text(source.name,'Workspace name',120,true),
  type,
  description:text(source.description,'Workspace description',4000),
  pages,projects,clients,meetings,operations,goals,resources,
  createdAt:safeDate(source.createdAt,'Workspace created date'),
  updatedAt:safeDate(source.updatedAt,'Workspace updated date')
 };
}
function makeWorkspaceId(){
 return globalThis.crypto?.randomUUID?.()||'workspace-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
}
function createBackup(workspaces,opts={}){
 if(!Array.isArray(workspaces)||!workspaces.length)throw new Error('There are no workspaces to back up.');
 if(workspaces.length>5000)throw new Error('The workspace count exceeds the backup limit.');
 const migrated=workspaceService.migrateWorkspaces(workspaces);
 if(migrated.length!==workspaces.length)throw new Error('One or more workspaces could not be included safely.');
 const safe=migrated.map(safeWorkspace);
 uniqueIds(safe,'workspace');
 const date=opts.now instanceof Date?opts.now:new Date(opts.now?.now??opts.now??Date.now());
 if(Number.isNaN(date.getTime()))throw new Error('The backup date is invalid.');
 return{format:FORMAT,schemaVersion:SCHEMA_VERSION,product:PRODUCT,createdAt:date.toISOString(),workspaceCount:safe.length,resourceFilesIncluded:false,resourceFilesNote:NOTE,workspaces:safe};
}
function parseBackup(input){
 let parsed;
 if(typeof input==='string'){
  if(byteLength(input)>MAX_WORKSPACE_BACKUP_BYTES)throw new Error('The backup file is too large to open safely.');
  try{parsed=JSON.parse(input);}catch{throw new Error('The selected file is not valid JSON.');}
 }else{
  try{const encoded=JSON.stringify(input);if(typeof encoded!=='string'||byteLength(encoded)>MAX_WORKSPACE_BACKUP_BYTES)throw new Error('The backup file is too large to open safely.');parsed=JSON.parse(encoded);}catch(error){if(/too large/.test(error.message))throw error;throw new Error('The selected backup is not valid data.');}
 }
 if(!parsed||typeof parsed!=='object'||Array.isArray(parsed)||parsed.format!==FORMAT)throw new Error('This is not a Brightdesk Workspace backup.');
 if(parsed.product!==PRODUCT)throw new Error('This backup was not created by Brightdesk Workspace.');
 if(parsed.schemaVersion!==SCHEMA_VERSION)throw new Error('This Workspace backup version is not supported by this application.');
 if(typeof parsed.createdAt!=='string'||Number.isNaN(Date.parse(parsed.createdAt)))throw new Error('The backup creation date is invalid.');
 if(!Array.isArray(parsed.workspaces)||!parsed.workspaces.length||parsed.workspaces.length>5000)throw new Error('The backup does not contain a valid workspace list.');
 if(parsed.workspaceCount!==parsed.workspaces.length)throw new Error('The backup workspace count does not match its contents.');
 if(parsed.resourceFilesIncluded!==false)throw new Error('This backup contains an unsupported external-file payload.');
 const workspaces=parsed.workspaces.map(safeWorkspace);
 uniqueIds(workspaces,'workspace');
 const normalized={format:FORMAT,schemaVersion:SCHEMA_VERSION,product:PRODUCT,createdAt:new Date(parsed.createdAt).toISOString(),workspaceCount:workspaces.length,resourceFilesIncluded:false,resourceFilesNote:NOTE,workspaces};
 if(byteLength(JSON.stringify(normalized))>MAX_WORKSPACE_BACKUP_BYTES)throw new Error('The normalized backup is too large to open safely.');
 return normalized;
}
function mergeBackupWorkspaces(existing,restored){
 if(!Array.isArray(existing)||!Array.isArray(restored)||!restored.length)throw new Error('A valid backup workspace list is required.');
 const used=new Set(existing.map(w=>recordId(w.id,'Existing workspace')));
 const additions=restored.map(source=>{
  const item=safeWorkspace(source);
  if(used.has(item.id)){
   let id;
   do{id=makeWorkspaceId();}while(used.has(id));
   item.id=id;
  }
  used.add(item.id);
  return item;
 });
 return [...existing,...additions];
}
const api={MAX_WORKSPACE_BACKUP_BYTES,createBackup,parseBackup,mergeBackupWorkspaces};
if(typeof window!=='undefined')window.BrightdeskWorkspaceBackup=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
