/** Local immutable release store. A single atomic pointer selects a validated release. */
import {existsSync,mkdirSync,mkdtempSync,openSync,closeSync,fsyncSync,writeFileSync,readFileSync,renameSync,rmSync,readdirSync,unlinkSync,lstatSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {loadRelease,defaultDataDir} from './release-manifest.mjs';
import {validateRelease,sidecar} from './knowledge-release.mjs';
import {canonicalJson} from './dist/snapshot-evaluation.js';
import {assertSafeJson} from './dist/foundation-validation.js';
export const defaultKnowledgeStore=fileURLToPath(new URL('./private/knowledge/',import.meta.url));
const digestPattern=/^[0-9a-f]{64}$/;
const revisionPattern=/^[a-zA-Z0-9][a-zA-Z0-9.-]*$/;
const assert=(x,msg)=>{if(!x)throw Error(msg);};
function writeDurable(path,bytes){const fd=openSync(path,'wx',0o600);try{writeFileSync(fd,bytes);fsyncSync(fd);}finally{closeSync(fd);}}
function syncDirectory(dir){if(process.platform==='win32')return;const fd=openSync(dir,'r');try{fsyncSync(fd);}finally{closeSync(fd);}}
const locations=storeDir=>({root:resolve(storeDir),releases:join(resolve(storeDir),'releases'),active:join(resolve(storeDir),'active.private.json'),lock:join(resolve(storeDir),'publication.lock')});
function withLock(storeDir,operation){const l=locations(storeDir);mkdirSync(l.root,{recursive:true,mode:0o700});mkdirSync(l.releases,{recursive:true,mode:0o700});let fd;try{fd=openSync(l.lock,'wx',0o600);}catch(e){if(e.code==='EEXIST')throw Error('Knowledge publication lock is held; do not remove it while a writer is active');throw e;}try{writeFileSync(fd,String(process.pid));fsyncSync(fd);return operation(l);}finally{try{closeSync(fd);}finally{unlinkSync(l.lock);}}}
function pointer(l){if(!existsSync(l.active))return null;const st=lstatSync(l.active);assert(st.isFile()&&st.size<=4096,'Invalid knowledge active pointer');const p=JSON.parse(readFileSync(l.active,'utf8'));assertSafeJson(p);assert(p&&Object.keys(p).sort().join('|')==='digest|revision|schemaVersion'&&p.schemaVersion===1&&typeof p.digest==='string'&&digestPattern.test(p.digest)&&typeof p.revision==='string'&&revisionPattern.test(p.revision),'Invalid knowledge active pointer');return p;}
function installed(l,digest){assert(typeof digest==='string'&&digestPattern.test(digest),'Invalid release digest');const dir=join(l.releases,digest);assert(lstatSync(dir).isDirectory(),'Invalid installed release directory');const release=loadRelease({dataDir:dir});assert(release.manifestHash===digest,'Installed release manifest hash mismatch');validateRelease(release);return release;}
function active(l){const p=pointer(l);if(!p)return null;const r=installed(l,p.digest);assert(r.manifest.revision===p.revision,'Active release revision mismatch');return r;}
/** Fail closed on a missing/invalid explicitly selected store; never silently use a different release. */
export function loadSelectedKnowledge(storeDir){const r=active(locations(storeDir));assert(r,'No selected knowledge release in store');return r;}
function allInstalled(l){if(!existsSync(l.releases))return [];const entries=readdirSync(l.releases,{withFileTypes:true}).filter(x=>digestPattern.test(x.name));assert(entries.length<=500,'Release store review required: limit reached');return entries.map(x=>installed(l,x.name)).sort((a,b)=>a.manifest.revision<b.manifest.revision?-1:a.manifest.revision>b.manifest.revision?1:0);}
export function listKnowledgeReleases(storeDir){const l=locations(storeDir),current=active(l);return allInstalled(l).map(r=>({revision:r.manifest.revision,digest:r.manifestHash,active:r.manifestHash===current?.manifestHash,predecessor:r.manifest.predecessor??null,publishedAt:r.manifest.publishedAt??null}));}
function writePointer(l,r){const temp=join(l.root,'active.private.json.'+randomUUID()+'.tmp');try{writeDurable(temp,JSON.stringify({schemaVersion:1,revision:r.manifest.revision,digest:r.manifestHash})+'\n');renameSync(temp,l.active);try{syncDirectory(l.root);}catch{return {durabilityWarning:'Pointer committed; directory fsync could not be confirmed'};}return {};}finally{if(existsSync(temp))unlinkSync(temp);}}
const pick=(x,keys)=>Object.fromEntries(keys.map(k=>[k,x[k]]));
function immutableRecords(b){if(!b)return new Map();const out=new Map();const add=(group,records,keys)=>{for(const x of records)out.set(group+':'+x.id,canonicalJson(keys?pick(x,keys):x));};
 add('scope',b.claims.scopes.map(x=>({...x,requiredTags:x.requiredTags.slice().sort()})));add('source',b.sources.records,['url','lineageId','kind','gameVersion','publishedAt','synthetic']);
 add('methodology',b.claims.methodologies.map(x=>({...x,properties:x.properties.slice().sort()})),['properties','minimumIndependentSources','stageIds','statUnits']);
 add('claim',[...b.claims.records,...b.claims.historicalRecords,...b.candidates.records].map(x=>({...x,sourceIds:x.sourceIds.slice().sort(),lineageIds:x.lineageIds.slice().sort(),dependencyIds:x.dependencyIds.slice().sort()})),['subjectId','property','value','unit','scopeId','gameVersion','sourceIds','lineageIds','methodologyId','dependencyIds']);
 add('scenario',b.scenarios.records,['purpose','assumptions']);add('reference',b.benchmarks.references);add('benchmark',b.benchmarks.records);add('resolution',b.claims.resolutions);add('compatibility-exception',b.claims.compatibilityExceptions);return out;
}
function assertStableIds(previous,next){const a=immutableRecords(sidecar(previous)),b=immutableRecords(sidecar(next));for(const [k,v] of b)assert(!a.has(k)||a.get(k)===v,'Immutable knowledge ID changed; assign a new ID: '+k);}
/** Publish validated captured bytes. Any failed validation/write leaves the old active pointer selected. */
export function publishKnowledgeRelease({storeDir=defaultKnowledgeStore,dataDir=defaultDataDir,manifestPath=join(dataDir,'knowledge-release.json')}={}){
 const candidate=loadRelease({dataDir,manifestPath});validateRelease(candidate);
 return withLock(storeDir,l=>{const current=active(l),prior=allInstalled(l);const sameRevision=prior.find(r=>r.manifest.revision===candidate.manifest.revision);assert(!sameRevision||sameRevision.manifestHash===candidate.manifestHash,'Release revision already exists with different content');
  if(current?.manifestHash===candidate.manifestHash)return {revision:candidate.manifest.revision,digest:candidate.manifestHash,unchanged:true};
  if(current)assert(candidate.manifest.schemaVersion===2&&candidate.manifest.predecessor===current.manifest.revision,'Publication predecessor does not match selected release; use explicit rollback for history');
  for(const r of prior)assertStableIds(r,candidate);
  const destination=join(l.releases,candidate.manifestHash);
  if(!existsSync(destination)){
   const stage=mkdtempSync(join(l.releases,'.stage-'));try{for(const name of candidate.names()){const target=join(stage,name+'.json');mkdirSync(dirname(target),{recursive:true});writeDurable(target,candidate.bytes(name));}writeDurable(join(stage,'knowledge-release.json'),candidate.manifestBytes());
    const staged=loadRelease({dataDir:stage});assert(staged.manifestHash===candidate.manifestHash,'Staged manifest differs');validateRelease(staged);if(existsSync(join(stage,'rulesets')))syncDirectory(join(stage,'rulesets'));syncDirectory(stage);renameSync(stage,destination);syncDirectory(l.releases);
   }finally{if(existsSync(stage))rmSync(stage,{recursive:true,force:true});}
  }
  const ready=installed(l,candidate.manifestHash);const durability=writePointer(l,ready);return {revision:ready.manifest.revision,digest:ready.manifestHash,unchanged:false,...durability};
 });
}
/** Explicit rollback selects existing immutable data; never changes historical evaluation or workflow state. */
export function rollbackKnowledgeRelease(storeDir,revisionOrDigest){return withLock(storeDir,l=>{const current=active(l);assert(current,'No active release to roll back');const target=allInstalled(l).find(r=>r.manifest.revision===revisionOrDigest||r.manifestHash===revisionOrDigest);assert(target,'Unknown installed release');if(target.manifestHash===current.manifestHash)return {revision:target.manifest.revision,digest:target.manifestHash,unchanged:true};const durability=writePointer(l,target);return {revision:target.manifest.revision,digest:target.manifestHash,unchanged:false,...durability};});}
