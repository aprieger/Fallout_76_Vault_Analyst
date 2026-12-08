import {existsSync,lstatSync,readFileSync,openSync,writeFileSync,fsyncSync,closeSync,renameSync,unlinkSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {replay,append} from './community.mjs';
const limit=16*1024*1024;
const requirePrivate=path=>{if(typeof path!=='string'||!path.endsWith('.private.json'))throw Error('Use a .private.json community store');};
export function loadCommunity(path,{required=false}={}){
  requirePrivate(path);
  if(!existsSync(path)){if(required)throw Error('Community store not found');return {schemaVersion:1,events:[]};}
  const st=lstatSync(path);
  if(!st.isFile()||st.isSymbolicLink()||st.size>limit)throw Error('Unsafe or oversized community store');
  const log=JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''));replay(log);return log;
}
export function recordCommunityBatch(path,events){
  requirePrivate(path);if(!Array.isArray(events)||events.length===0||events.length>100)throw Error('Batch must contain 1–100 events');
  const lock=path+'.lock',fd=openSync(lock,'wx',0o600);let temp;
  try{
    let log=loadCommunity(path);for(const event of events)log=append(log,event);
    const result=replay(log);const bytes=JSON.stringify(log,null,2);if(Buffer.byteLength(bytes)>limit)throw Error('Community store too large');
    temp=path+'.'+randomUUID()+'.tmp';const out=openSync(temp,'wx',0o600);
    try{writeFileSync(out,bytes);fsyncSync(out)}finally{closeSync(out)}
    renameSync(temp,path);temp=undefined;return result;
  }finally{if(temp&&existsSync(temp))unlinkSync(temp);closeSync(fd);unlinkSync(lock);}
}
export const recordCommunity=(path,event)=>recordCommunityBatch(path,[event]);
/** An explicit validated backup, never an overwrite of a working history. */
export function backupCommunity(source,destination){requirePrivate(destination);const log=loadCommunity(source,{required:true});writeFileSync(destination,JSON.stringify(log,null,2)+'\n',{flag:'wx',mode:0o600});return {events:log.events.length};}
