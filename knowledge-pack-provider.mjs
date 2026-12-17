/** Read-only historical MI-1 pack provider. Exact trusted content pins, not live certification. */
import {readFileSync, lstatSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const require=(ok,message)=>{if(!ok)throw new Error(message)};
export const snapshotId='6fd8708f59efd0d00d2526ef041bcbee2ca0e520c17548f84e24623d8d6fec8d';
export const packId='0ef6ca55ae3ab0df7883a0296fc8ce0b344e97ded19bf83363445a7449e84613';
const datasetHash='8e5663e852b086aae4a3929a6d1f1eddc1b3880407346e3aaa9632a59574543d';
const identities=Object.freeze({'weapon:10mm-pistol':Object.freeze(['00004822','10mm',61,'c2be384ee3cf3b5f592625c2b10770f2f7fe3c8fa766f1bb92bd8545ab7256f1']),'weapon:handmade-rifle':Object.freeze(['00113854','DLC04_HandMadeGun',58,'e26ec76e337acaeab8b6136d944c3dbc3ffa56ba7b46a90bc488f673dfc95fb2'])});
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
function read(dir,name){const p=join(dir,name),s=lstatSync(p);require(s.isFile()&&s.size<=32*1024*1024,'Invalid pack file');return readFileSync(p)}
function keys(o,expected){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===expected.split('|').sort().join('|')}
export function loadKnowledgePack(dir,{expectedSnapshot=snapshotId}={}){
 require(typeof dir==='string'&&dir.length>0,'Explicit pack directory required');
 const mb=read(dir,'manifest.json'),db=read(dir,'weapon-graphs.json');
 const m=JSON.parse(mb),d=JSON.parse(db);
 require(keys(m,'schemaVersion|compilerRevision|snapshotId|sourceIdentity|productionEligible|mode|coverage|checks|files|limitations|packId')&&m.schemaVersion===1&&m.compilerRevision==='mi-preview-pack-v1'&&m.mode==='historical-native-preview'&&m.productionEligible===false,'Unsupported pack manifest');
 require(m.snapshotId===snapshotId&&m.snapshotId===expectedSnapshot&&d.snapshotId===snapshotId,'Snapshot mismatch');
 // MI-1 writes sorted compact ASCII JSON plus LF. Remove the exact top-level
 // packId member from the original bytes, preserving Python numeric lexemes.
 const raw=mb.toString('utf8'),member=`"packId":"${packId}",`;
 require(m.packId===packId&&raw.split(member).length===2&&sha(Buffer.from(raw.replace(member,'')))===packId,'Manifest digest mismatch');
 require(keys(m.files,'weapon-graphs.json')&&m.files['weapon-graphs.json']===datasetHash&&sha(db)===datasetHash,'Dataset digest mismatch');
 require(keys(d,'schemaVersion|snapshotId|productionEligible|graphs')&&d.schemaVersion===1&&d.productionEligible===false&&keys(d.graphs,Object.keys(identities).join('|')),'Unsupported graph dataset');
 require(m.sourceIdentity.gameVersion==='1.7.28.16'&&m.sourceIdentity.masterSha256==='d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed','Source identity mismatch');
 require(Array.isArray(m.checks)&&m.checks.length===2,'Incomplete checks');
 for(const [id,[form,editor,count,digest]] of Object.entries(identities)){
  const g=d.graphs[id],r=g.reference,c=m.checks.filter(x=>x.identity===id);
  require(c.length===1&&c[0].graphSha256===digest&&c[0].fixtureParity===true&&c[0].exactLevel===45&&c[0].rootCount===count&&c[0].productionEligible===false,'Graph check mismatch');
  require(g.productionEligible===false&&g.populationComplete===false&&r.productionEligible===false&&r.grade===null&&r.weapon===form&&r.editorId===editor&&r.level===45&&g.roots.length===count&&g.version===m.sourceIdentity.gameVersion&&g.masterSha256===m.sourceIdentity.masterSha256&&g.archiveSha256===m.sourceIdentity.archiveSha256,'Graph scope mismatch');
 }
 freeze(m);freeze(d);
 function resolve(identity,level){require(typeof identity==='string'&&level===45,'Unsupported exact level or identity');const id=Object.keys(identities).find(k=>k===identity||identities[k][0]===identity);require(id,'Unknown equipment identity');return freeze({canonicalId:id,nativeFormId:identities[id][0],level,graph:d.graphs[id],productionEligible:false});}
 return Object.freeze({manifest:m,resolve,productionEligible:false});
}
