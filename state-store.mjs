// Local-only state. No automatic exports or game writes. Single-writer lock and atomic rename.
import {readFileSync,writeFileSync,openSync,closeSync,fsyncSync,renameSync,unlinkSync,existsSync,lstatSync,realpathSync,statSync} from 'node:fs';
import {dirname,resolve,basename} from 'node:path';
import {randomUUID} from 'node:crypto';
import {newState,emptyControl,validateAction} from './dist/optimization.js';
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const string=x=>typeof x==='string';
const time=x=>string(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const assert=(condition,message='Invalid optimization state; restore a valid backup')=>{if(!condition)throw Error(message);};
const statuses=['pending','reviewed','confirmed','completed','skipped','removed','blocked'];
const scoped=(id,s)=>string(id)&&id.startsWith(s.snapshotId+':')&&/^\d+$/.test(id.slice(s.snapshotId.length+1));
export function validateState(s){
 assert(object(s));assert(s.schemaVersion===1,'Unsupported user-state schema; use a compatible release or explicit migration');assert(string(s.snapshotId)&&s.snapshotId.length>0&&object(s.controls)&&Array.isArray(s.checklists)&&Array.isArray(s.history));
 for(const [id,c] of Object.entries(s.controls)){assert(scoped(id,s)&&object(c)&&Object.keys(c).length===Object.keys(emptyControl()).length);for(const key of Object.keys(emptyControl()))validateAction({key,value:c[key]});}
 for(const [i,c] of s.checklists.entries()){assert(object(c)&&c.schemaVersion===1&&c.id===`checklist-${i+1}`&&c.snapshotId===s.snapshotId&&c.kind==='review'&&string(c.name)&&c.name.trim()&&string(c.description)&&(c.character===null||string(c.character))&&time(c.createdAt)&&time(c.modifiedAt)&&string(c.catalogRevision)&&string(c.rulesetVersion)&&Array.isArray(c.entries));const seen=new Set();for(const e of c.entries){assert(object(e)&&scoped(e.itemId,s)&&!seen.has(e.itemId)&&statuses.includes(e.status)&&string(e.signature)&&(e.reason===undefined||string(e.reason)));seen.add(e.itemId);}}
 for(const [i,d] of s.history.entries())assert(object(d)&&d.schemaVersion===1&&d.id===`decision-${i+1}`&&d.snapshotId===s.snapshotId&&scoped(d.itemId,s)&&string(d.type)&&Object.hasOwn(d,'previous')&&Object.hasOwn(d,'next')&&string(d.note)&&time(d.at));
 return s;
}
export function safeStatePath(path,input){assert(string(path)&&path.endsWith('.private.json'),'State filename must end with .private.json');const dest=resolve(realpathSync(dirname(resolve(path))),basename(path));const original=realpathSync(input);assert(dest!==original,'Cannot use inventory export as state');if(existsSync(dest)){const st=lstatSync(dest),src=statSync(original);assert(st.isFile()&&!st.isSymbolicLink()&&!(st.dev===src.dev&&st.ino===src.ino),'Unsafe state destination');}return dest;}
export function loadState(path,snapshotId){if(!existsSync(path))return newState(snapshotId);assert(statSync(path).size<=128*1024*1024,'State exceeds 128 MiB');const s=validateState(JSON.parse(readFileSync(path,'utf8')));assert(s.snapshotId===snapshotId,'Snapshot changed; retain the previous state and select a new state file');return s;}
export function withState(path,input,snapshotId,fn){const dest=safeStatePath(path,input);const lock=dest+'.lock';const fd=openSync(lock,'wx',0o600);let temp;try{const previous=loadState(dest,snapshotId);const {state,result}=fn(previous);validateState(state);assert(state.snapshotId===snapshotId);if(JSON.stringify(previous)!==JSON.stringify(state)||!existsSync(dest)){temp=dest+'.'+randomUUID()+'.tmp';const out=openSync(temp,'wx',0o600);try{writeFileSync(out,JSON.stringify(state,null,2));fsyncSync(out);}finally{closeSync(out);}renameSync(temp,dest);temp=undefined;}return result;}finally{if(temp&&existsSync(temp))unlinkSync(temp);closeSync(fd);unlinkSync(lock);}}
