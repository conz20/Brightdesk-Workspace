'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const crypto=require('node:crypto');

const MAX_RESOURCE_BYTES=100*1024*1024;
const ALLOWED_RESOURCE_EXTENSIONS=Object.freeze(['.docx','.xlsx','.xlsm','.csv','.tsv','.pptx','.txt','.md','.pdf','.png','.jpg','.jpeg','.webp','.gif','.mp3','.wav','.m4a','.mp4','.mov']);
const RESOURCE_ID_PATTERN=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function safeMetadata(id,record,stat){
 return{id,name:record.name,extension:record.extension,size:stat.size,modifiedAt:stat.mtime.toISOString()};
}

class WorkspaceResourceStore{
 constructor(userDataDirectory){
  if(typeof userDataDirectory!=='string'||!path.isAbsolute(userDataDirectory))throw new Error('A local absolute application data directory is required.');
  this.registryPath=path.join(userDataDirectory,'workspace-resource-registry.json');
  this.writeQueue=Promise.resolve();
 }
 async readRegistry(){
  let parsed;
  try{parsed=JSON.parse(await fs.readFile(this.registryPath,'utf8'));}
  catch(error){if(error.code==='ENOENT')return{};throw new Error('The local Workspace resource registry could not be read safely.');}
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('The local Workspace resource registry is invalid.');
  for(const [id,record] of Object.entries(parsed)){
   if(!RESOURCE_ID_PATTERN.test(id)||!record||typeof record!=='object'||Array.isArray(record)||typeof record.path!=='string'||!path.isAbsolute(record.path)||typeof record.name!=='string'||typeof record.extension!=='string'||!ALLOWED_RESOURCE_EXTENSIONS.includes(record.extension)||path.extname(record.path).toLowerCase()!==record.extension)throw new Error('The local Workspace resource registry contains an invalid entry.');
  }
  return parsed;
 }
 async writeRegistry(registry){
  await fs.mkdir(path.dirname(this.registryPath),{recursive:true,mode:0o700});
  const temporaryPath=this.registryPath+'.'+crypto.randomUUID()+'.tmp';
  try{
   await fs.writeFile(temporaryPath,JSON.stringify(registry,null,2)+'\n',{encoding:'utf8',mode:0o600,flag:'wx'});
   await fs.rename(temporaryPath,this.registryPath);
   await fs.chmod(this.registryPath,0o600).catch(()=>{});
  }catch(error){
   await fs.rm(temporaryPath,{force:true}).catch(()=>{});
   throw new Error('The local Workspace resource registry could not be saved safely: '+error.message);
  }
 }
 mutate(mutator){
  const run=this.writeQueue.then(async()=>{
   const registry=await this.readRegistry();
   const result=await mutator(registry);
   await this.writeRegistry(registry);
   return result;
  });
  this.writeQueue=run.catch(()=>{});
  return run;
 }
 async registerFile(filePath){
  if(typeof filePath!=='string'||!filePath.trim())throw new Error('Choose a local file first.');
  let realPath,stat;
  try{realPath=await fs.realpath(filePath);stat=await fs.stat(realPath);}
  catch{throw new Error('The selected local file could not be found or accessed.');}
  if(!stat.isFile())throw new Error('Choose a file, not a folder.');
  const extension=path.extname(realPath).toLowerCase();
  if(!ALLOWED_RESOURCE_EXTENSIONS.includes(extension))throw new Error('This file type cannot be added as a Workspace resource.');
  if(stat.size>MAX_RESOURCE_BYTES)throw new Error('Workspace resources must be 100 MB or smaller.');
  const id=crypto.randomUUID();
  const record={path:realPath,name:path.basename(realPath),extension,registeredAt:new Date().toISOString()};
  return this.mutate(registry=>{registry[id]=record;return safeMetadata(id,record,stat);});
 }
 async resolvePath(id){
  if(typeof id!=='string'||!RESOURCE_ID_PATTERN.test(id))throw new Error('This Workspace resource reference is invalid.');
  await this.writeQueue;
  const registry=await this.readRegistry(),record=registry[id];
  if(!record)throw new Error('This local resource is no longer linked to Workspace.');
  let realPath,stat;
  try{realPath=await fs.realpath(record.path);stat=await fs.stat(realPath);}
  catch{throw new Error('The original file could not be found. It may have been moved or deleted.');}
  if(!stat.isFile()||path.extname(realPath).toLowerCase()!==record.extension)throw new Error('The original file is no longer a supported Workspace resource.');
  return realPath;
 }
 async getMetadata(id){
  const filePath=await this.resolvePath(id);
  const registry=await this.readRegistry(),record=registry[id],stat=await fs.stat(filePath);
  return safeMetadata(id,record,stat);
 }
 async remove(id){
  if(typeof id!=='string'||!RESOURCE_ID_PATTERN.test(id))throw new Error('This Workspace resource reference is invalid.');
  return this.mutate(registry=>{
   if(!Object.hasOwn(registry,id))return false;
   delete registry[id];return true;
  });
 }
}

module.exports={WorkspaceResourceStore,MAX_RESOURCE_BYTES,ALLOWED_RESOURCE_EXTENSIONS};
