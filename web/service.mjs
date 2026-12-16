import {createHash,randomUUID} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,renameSync,existsSync,openSync,closeSync,unlinkSync,fsyncSync} from 'node:fs';
import {join} from 'node:path';
import {parseInventory} from '../dist/importer.js';
import {catalog,legendary,sources,metadata} from '../dist/catalog.js';
import {archetypes} from '../dist/gear-data.js';
import {profileFromArchetype,validateProfiles} from '../dist/builds.js';
import {defaultUserPreferences} from '../dist/evaluation.js';
import {evaluatorForStore} from '../community-evaluation.mjs';
import {newState,queues,bulkControls,createChecklist,checklistAction,refreshChecklists,cleanupReport,reconcile} from '../dist/optimization.js';
import {validateState} from '../state-store.mjs';
import {estimateOwned,estimateWeapon,previewCatalog,previewScenarios,methodology} from '../weapon-mvp.mjs';
const now=()=>new Date().toISOString();
const assert=(x,msg='Invalid request')=>{if(!x)throw Error(msg)};
const equipment=i=>[4,8].includes(i.stats.filterFlag)||i.category==='weapon'||i.category==='protective_apparel';
const scenarioOf=b=>{const v=b.weaponScenario??'standard';assert(previewScenarios.some(s=>s.id===v),'Invalid weapon scenario');return v};
const safePreview=(item,scenario)=>{try{return estimateOwned(item,scenario)}catch{return {status:'unavailable',reason:'Weapon preview evidence/model unavailable; no grade calculated.',estimatedGrade:null,estimatedDps:null,installedPerformance:null,installedGrade:null,certifiedGrade:null,confidence:'Unknown',productionEligible:false}}};
export function service(dir){
 mkdirSync(dir,{recursive:true,mode:0o700});const path=join(dir,'application.private.json');const lock=path+'.lock';
 const read=()=>{const d=existsSync(path)?JSON.parse(readFileSync(path,'utf8')):{schemaVersion:1,snapshots:[],profiles:[]};assert(d.schemaVersion===1&&Array.isArray(d.snapshots)&&Array.isArray(d.profiles),'Invalid local state');for(const s of d.snapshots)validateState(s.workflow);return d};
 const write=fn=>{const fd=openSync(lock,'wx',0o600);let tmp;try{const d=read(),result=fn(d);tmp=path+'.'+randomUUID()+'.tmp';const out=openSync(tmp,'wx',0o600);try{writeFileSync(out,JSON.stringify(d));fsyncSync(out)}finally{closeSync(out)}renameSync(tmp,path);tmp=null;return result}finally{if(tmp&&existsSync(tmp))unlinkSync(tmp);closeSync(fd);unlinkSync(lock)}};
 const pending=new Map();
 const evaluate=(inventory,profiles)=>{const context={evaluatedAt:now(),gameVersion:metadata.gameVersion,importGameVersion:null};const engine=evaluatorForStore(undefined,context);const items=inventory.items.filter(equipment);return {context,evaluations:items.map(i=>engine.evaluateItem(i,profiles.filter(p=>p.characterId===null||p.characterId===i.character),defaultUserPreferences,context)),versions:{catalog:engine.knowledge.metadata.catalogVersion,mechanics:engine.knowledge.metadata.mechanicsRevision,ruleset:engine.rules.version,community:engine.communityRevision}}};
 const rows=s=>queues(s.inventory.items.filter(equipment),s.evaluations,s.workflow);
 const summary=s=>({id:s.id,createdAt:s.createdAt,characters:s.inventory.characters,records:s.inventory.items.length,quantity:s.inventory.items.reduce((n,i)=>n+(i.quantity??0),0),warnings:s.inventory.issues,versions:s.versions,context:s.context,exporterVersion:s.inventory.exporterVersion,report:cleanupReport(rows(s),s.workflow,now())});
 const get=(d,id)=>{const s=d.snapshots.find(s=>s.id===id);assert(s,'Unknown snapshot');return s};
 return {handle(action,b={}){
 if(action==='index'){const d=read();return {snapshots:d.snapshots.map(summary),profiles:d.profiles,archetypes:archetypes.records,metadata}}
 if(action==='catalog')return {catalog,legendary,sources,metadata};
 if(action==='weaponCatalog')return previewCatalog();
 if(action==='weaponEstimate'){assert(typeof b.equipmentId==='string'&&b.equipmentId.length<=120&&Number.isSafeInteger(b.level)&&b.level>0&&Array.isArray(b.effects)&&b.effects.length<=4&&b.effects.every(e=>e&&typeof e.effectId==='string'&&e.effectId.length<=120&&Number.isSafeInteger(e.slot)),'Invalid weapon query');return estimateWeapon(b.equipmentId,b.level,b.effects,scenarioOf(b));}
 if(action==='preview'){assert(typeof b.text==='string'&&Buffer.byteLength(b.text)<=25*1024*1024,'Invalid or oversized export');const checksum=createHash('sha256').update(b.text).digest('hex');let id='evaluation-'+checksum;const d=read();const prior=d.snapshots.find(s=>s.id===id);const missingLegacyWeapon=prior?.inventory.items.some(i=>i.category==='weapon'&&!prior.evaluations.some(e=>e.itemId===i.id))??false;if(missingLegacyWeapon)id+='-mvp1';const inventory=parseInventory(b.text,catalog,id,legendary);const existing=d.snapshots.find(s=>s.id===id);const profiles=d.profiles.length?d.profiles:[profileFromArchetype(archetypes.records[0])];const s={id,createdAt:now(),inventory,...evaluate(inventory,profiles),workflow:newState(id)};pending.clear();const token=randomUUID();pending.set(token,s);return {token,duplicate:!!existing,reimportLegacy:missingLegacyWeapon&&!existing,...summary(s),sample:inventory.items.slice(0,12),matched:inventory.items.filter(equipment).filter(i=>i.match?.status==='matched').length,effects:inventory.items.filter(equipment).flatMap(i=>i.effects).filter(e=>e.match?.status==='matched').length}}
 if(action==='cancel'){pending.delete(b.token);return {ok:true}}
 if(action==='confirm'){const s=pending.get(b.token);assert(s,'Preview expired');const result=write(d=>{if(!d.snapshots.some(x=>x.id===s.id))d.snapshots.push(s);return {id:s.id}});pending.delete(b.token);return result}
 if(action==='snapshot'){const s=get(read(),b.id),scenario=scenarioOf(b);return {...summary(s),rows:rows(s).map(r=>({...r,weaponPreview:safePreview(r.item,scenario)})),weaponScenario:scenario,weaponMethodology:methodology,weaponScenarios:previewScenarios,legacyMissingWeapons:s.inventory.items.filter(i=>i.category==='weapon'&&!s.evaluations.some(e=>e.itemId===i.id)).length,checklists:s.workflow.checklists,history:s.workflow.history}}
 if(action==='report'){const s=get(read(),b.id);return cleanupReport(rows(s),s.workflow,now())}
 if(action==='compare'){const d=read(),a=get(d,b.id),c=get(d,b.other);return {before:summary(a),after:summary(c),candidates:reconcile(rows(a),rows(c)),warning:'Candidates are uncertain; no decisions transferred.'}}
 if(action==='export')return read();
 if(action==='delete')return write(d=>{assert(b.confirm==='DELETE','Confirmation required');get(d,b.id);d.snapshots=d.snapshots.filter(s=>s.id!==b.id);return {ok:true}});
 if(action==='profile')return write(d=>{const a=archetypes.records.find(a=>a.id===b.archetype);assert(a&&typeof b.name==='string'&&b.name.trim()&&b.name.length<=100,'Invalid profile');const p=profileFromArchetype(a,randomUUID(),null);p.name=b.name.trim();d.profiles.push(p);assert(!validateProfiles(d.profiles,archetypes,new Set(legendary.map(e=>e.id))).length);return p});
 if(action==='profileToggle')return write(d=>{const p=d.profiles.find(p=>p.id===b.id);assert(p&&typeof b.active==='boolean');p.active=b.active;return p});
 if(action==='control'||action==='checklist'||action==='createChecklist'){const run=d=>{const s=get(d,b.id),r=rows(s);assert(action==='createChecklist'||(Array.isArray(b.ids)&&b.ids.length<=10000&&b.ids.every(i=>typeof i==='string')));let result;if(action==='control'){assert(['reviewed','protected','favorite','collection','tradeHold','override'].includes(b.control?.key),'Unsupported control');result=bulkControls(s.workflow,r,b.ids,b.control,now(),!!b.preview);s.workflow=result.state}else if(action==='createChecklist'){s.workflow=createChecklist(s.workflow,r,b.name,now());result={id:s.workflow.checklists.at(-1).id}}else{result=checklistAction(s.workflow,r,b.checklistId,b.ids,b.operation,now(),!!b.preview);s.workflow=result.state}refreshChecklists(s.workflow,rows(s),now());validateState(s.workflow);return result};return b.preview?run(read()):write(run)}
 throw Error('Unknown operation');
 }};
}
