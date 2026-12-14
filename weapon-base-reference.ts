/** Exact-level, snapshot-scoped native field arithmetic. Not owned configuration evaluation. */
import {assertSafeJson,finite,requireValid} from './foundation-validation.js';
import {applyNumericOperation} from './mechanics.js';
import {candidateCycleDps} from './weapon-models.js';
import {resolveConfiguration} from './configuration.js';
import type {Item} from './importer.js';
interface CohortRow {equipmentId:string;formId:string;editorId:string;level:number;count:number;namedMod?:string}
export interface BaseCohort {schemaVersion:1;inventorySha256:string;records:CohortRow[]}
interface Operation {record:string;offset:number;property:number;type:number;function:number;possibleAlternative:boolean;value1:number;value2Raw:number;curve:string}
interface Channel {channel:'CVT0'|'DAMA';damageTypeId:string|null;curveId:string;curvePath:string;curveSha256:string;curveRecordSha256:string;point:number;rawAmount?:number}
interface NativeRaw {weaponType:number;flags:number;capacityUnits:number;ammoUnitsPerAttack:number;baseDamageField:number;secondaryDamageField:number;apCost:number;speed:number;reloadSpeed:number;attackDelaySeconds:number;projectiles:number|null;damageMultiplier:number|null;reloadAnimationSeconds:number|null;ammoFormId:string;projectileOverrideId:string|null;keywords:string[];conditionScaling:boolean;intrinsicFields:string[]}
interface NativeReference {equipmentId:string;weapon:string;editorId:string;level:number;ownedRecords:number;status:'reference-only'|'blocked';productionEligible:false;grade:null;templateScope:string;identityResolved:boolean;eligibleLevels:number[];weaponSha256?:string;raw:NativeRaw|null;channels:Channel[];curveBlockers:string[];template:{includes:{formId:string;flags:number[]}[]}|null;trace:{recordHashes:Record<string,string>;operations:Operation[];blockers:string[];collections:unknown[]}|null;blockers:string[]}
export interface BaseEvidence {schemaVersion:1;status:'reference-only';productionEligible:false;version:string;sourceSha256:string;archiveSha256:string;archiveOverrideStatus:'unverified';schemaSource:{commit:string;fo76Blob:string;commonBlob:string};snapshotHashes:Record<string,string>;references:NativeReference[]}
const SNAPSHOT_PINS:Record<string,string>={
 weap:'c542b7cb7feb99ea8b93788238a651cb6825bd7f827511cbe1a9976547e0fe6e',
 omod:'a0bfd72096a746fefc53420a7615d30262ea87794599418890f179800528f93d',
 kywd:'0c84f9bedd57e88f08acc5103ca22cff269338dc41dc30a2bb986f9e77232289',
 curv:'62ea4a15e2b0a7f467a9c6c7dee399d43b5998e8d3ba1c3ddc44a8c6ad8add0c',
 ench:'d8fac292fd2f07fda486d4739a9fde15dad815622ad5c9adf56e13649b880dfa',
 mgef:'9f18f04c5157ca7179baef6da4f4d44ead2ad561ab243629a68901a70c4cbb5a',
 perk:'438805929522f3c40764383d2932ab2f74e0ae57297e84158808ae161a453fc6'};
const sha=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const fid=(x:unknown):x is string=>typeof x==='string'&&/^[0-9A-F]{8}$/.test(x);
const nonnegative=(x:unknown):x is number=>finite(x)&&x>=0;
const count=(x:unknown):x is number=>nonnegative(x)&&Number.isSafeInteger(x);
function validateCohort(c:BaseCohort){
 assertSafeJson(c);requireValid(c.schemaVersion===1&&c.inventorySha256==='2efe7385623db4455825f970aa8deb6a1fecd25d6d8a87e7c8051e59cbc4fb24'&&c.records.length===27&&new Set(c.records.map(r=>r.equipmentId)).size===27&&c.records.every(r=>fid(r.formId)&&count(r.count)&&r.count>0&&count(r.level)&&r.level>0)&&c.records.reduce((n,r)=>n+r.count,0)===61,'Invalid original weapon cohort');
}
/** Do not count reference availability as an owned grade. Exact export hash checked by CLI. */
export function verifyBaseCohort(items:readonly Item[],cohort:BaseCohort){
 validateCohort(cohort);const weapons=items.filter(i=>i.category==='weapon');const grouped=new Map<string,number>();
 for(const item of weapons){const c=resolveConfiguration(item);const key=c.equipmentId+'@'+c.level;grouped.set(key,(grouped.get(key)??0)+1);}
 requireValid(weapons.length===61&&grouped.size===27&&cohort.records.every(r=>grouped.get(r.equipmentId+'@'+r.level)===r.count),'Original weapon identities/levels/counts differ');
 return {weaponRecords:61,distinctTypes:27,installedModsResolved:weapons.filter(i=>resolveConfiguration(i).installedModIds!==null).length};
}
/** Only a single direct numeric MUL+ADD with zero additive term and no curve is supported.
 * All alternative operations are treated as unresolved; no hidden ordering or rounding. */
function directScalar(base:number,property:number,ops:Operation[],integer=false):number|null{
 const relevant=ops.filter(o=>o.property===property);let value=base;
 if(relevant.length){const o=relevant[0];if(relevant.length!==1||o.possibleAlternative||o.type!==1||o.function!==1||o.value2Raw!==0||o.curve!=='00000000')return null;value=applyNumericOperation(base,'multiply',1+o.value1);}
 return nonnegative(value)&&(!integer||Number.isSafeInteger(value))?value:null;
}
function calculate(r:NativeReference,c:CohortRow){
 requireValid(r.equipmentId===c.equipmentId&&r.weapon===c.formId&&r.editorId===c.editorId&&r.level===c.level&&r.ownedRecords===c.count&&r.templateScope===(c.namedMod?'named-native-template':'native-default')&&r.grade===null&&r.productionEligible===false&&['reference-only','blocked'].includes(r.status),'Invalid native reference identity/scope');
 const raw=r.raw,t=r.trace,ops=t?.operations??[];
 requireValid(r.channels.every(ch=>nonnegative(ch.point)&&fid(ch.curveId)&&sha(ch.curveSha256)&&sha(ch.curveRecordSha256)&&((ch.channel==='CVT0'&&ch.damageTypeId===null)||(ch.channel==='DAMA'&&fid(ch.damageTypeId))))&&new Set(r.channels.map(ch=>ch.channel+':'+ch.damageTypeId)).size===r.channels.length,'Invalid linked curve evidence');
 if(r.identityResolved)requireValid(sha(r.weaponSha256)&&r.raw!==null&&r.eligibleLevels.includes(r.level)&&(!c.namedMod||r.template?.includes.some(m=>m.formId===c.namedMod)),'Missing native identity evidence');
 if(t)requireValid(r.template!==null&&r.template.includes.every(m=>fid(m.formId)&&sha(t.recordHashes[m.formId]))&&Object.keys(t.recordHashes).every(fid)&&Object.values(t.recordHashes).every(sha)&&ops.every(o=>fid(o.record)&&sha(t.recordHashes[o.record])&&count(o.offset)&&count(o.property)&&count(o.type)&&count(o.function)&&typeof o.possibleAlternative==='boolean'&&finite(o.value1)&&count(o.value2Raw)&&fid(o.curve)),'Invalid native property evidence');
 if(raw)requireValid([raw.weaponType,raw.flags,raw.capacityUnits,raw.ammoUnitsPerAttack,raw.baseDamageField].every(count)&&[raw.apCost,raw.speed,raw.reloadSpeed,raw.attackDelaySeconds].every(nonnegative)&&(raw.projectiles===null||count(raw.projectiles))&&(raw.damageMultiplier===null||nonnegative(raw.damageMultiplier))&&(raw.reloadAnimationSeconds===null||nonnegative(raw.reloadAnimationSeconds)),'Invalid native scalar fields');
 const traceUsable=r.identityResolved&&r.status==='reference-only'&&r.blockers.length===0&&!!raw&&!!t&&t.blockers.every(b=>b==='keyword_null_operation_unresolved');
 const direct=traceUsable&&raw?{capacityUnits:raw.weaponType===9?directScalar(raw.capacityUnits,12,ops,true):null,ammoUnitsPerAttack:raw.weaponType===9?directScalar(raw.ammoUnitsPerAttack,109,ops,true):null,projectiles:raw.projectiles===null?null:directScalar(raw.projectiles,51,ops,true),unroundedAPField:directScalar(raw.apCost,79,ops)}:{capacityUnits:null,ammoUnitsPerAttack:null,projectiles:null,unroundedAPField:null};
 // A curve sum is only arithmetic on linked inputs. Damage channels, pellet count,
 // explosions and intrinsic modifiers are not equivalent to complete attack damage.
 const curveComplete=r.identityResolved&&r.channels.length>0&&r.curveBlockers.length===0;
 const linkedCurvePointSum=curveComplete?r.channels.reduce((n,ch)=>applyNumericOperation(n,'add',ch.point),0):null;
 const unchangedCurveInputs=traceUsable&&curveComplete&&raw?.damageMultiplier===1&&!ops.some(o=>[28,77,106].includes(o.property));
 // The Phase 7.3.6 pistol convention is retained exactly, not generalized to
 // bolt, spin-up, charged, multi-projectile, or animation-driven attack timing.
 const pistol=(r.equipmentId==='weapon:10mm-pistol'||r.equipmentId==='weapon:44-pistol')&&unchangedCurveInputs&&raw?.weaponType===9&&direct.projectiles===1&&direct.ammoUnitsPerAttack===1&&r.channels.length===1&&r.channels[0].channel==='CVT0'&&raw.intrinsicFields.length===0&&!ops.some(o=>[7,65,94].includes(o.property));
 // Extend the single-projectile PRIMARY curve convention to ordinary ballistic
 // templates with unchanged damage and projectile fields. This is not a full
 // role model: no secondary attacks, resistance, ammo effects or timing.
 const primaryBallistic=unchangedCurveInputs&&raw?.weaponType===9&&raw.keywords.includes('WeaponTypeBallistic')&&!raw.keywords.some(k=>['WeaponTypeEnergy','WeaponTypeExplosive','WeaponTypeShotgun'].includes(k))&&!(raw.flags&(0x200|0x8|0x40000000))&&raw.projectileOverrideId==='00000000'&&!raw.conditionScaling&&raw.intrinsicFields.length===0&&direct.projectiles===1&&direct.ammoUnitsPerAttack===1&&r.channels.length===1&&r.channels[0].channel==='CVT0'&&!ops.some(o=>[7,65,80,84,85,93,94,104,105,110].includes(o.property)||(o.property===61&&!(o.type===4&&o.function===0&&!o.possibleAlternative&&o.curve==='00000000'&&o.value1===Number.parseInt(raw.ammoFormId,16))));
 const nominalPrimaryDamage=primaryBallistic?linkedCurvePointSum:null;
 const primaryBallisticReference=nominalPrimaryDamage!==null?{nominalPrimaryDamage,nominalPrimaryDamagePerCapacity:direct.capacityUnits!==null&&direct.capacityUnits>0?nominalPrimaryDamage*direct.capacityUnits:null,nominalPrimaryDamagePerAP:direct.unroundedAPField!==null&&direct.unroundedAPField>0?nominalPrimaryDamage/direct.unroundedAPField:null}:null;
 const nominalDamagePerAttack=pistol?linkedCurvePointSum:null;
 const nominalDamagePerMagazine=nominalDamagePerAttack!==null&&direct.capacityUnits!==null&&direct.capacityUnits>0?nominalDamagePerAttack*direct.capacityUnits:null;
 const nominalDamagePerAP=nominalDamagePerAttack!==null&&direct.unroundedAPField!==null&&direct.unroundedAPField>0?nominalDamagePerAttack/direct.unroundedAPField:null;
 const cycle=r.equipmentId==='weapon:10mm-pistol'&&pistol&&raw&&raw.speed===1&&raw.reloadSpeed===1&&!(raw.flags&(0x8000|0x200|0x8|0x400000|0x40000000))&&!raw.keywords.includes('AnimsSequentialReload')&&raw.attackDelaySeconds>0&&raw.reloadAnimationSeconds!==null&&raw.reloadAnimationSeconds>0&&direct.capacityUnits!==null&&direct.capacityUnits>0&&nominalDamagePerAttack!==null&&!ops.some(o=>[0,4,50,76,81,84,85,93].includes(o.property))?candidateCycleDps({kind:'magazine',damagePerAttack:nominalDamagePerAttack,attacksPerSecond:1/raw.attackDelaySeconds,magazine:direct.capacityUnits,reloadSeconds:raw.reloadAnimationSeconds,startupSeconds:0}):null;
 return {equipmentId:r.equipmentId,level:r.level,ownedRecords:r.ownedRecords,nativeIdentityResolved:r.identityResolved,templateTraceResolved:!!t,templateScope:r.templateScope,raw:r.raw,channels:r.channels,linkedCurvePointSum,unchangedCurveInputs,directNativeFields:direct,primaryBallisticReference,nominalDamagePerAttack,nominalDamagePerMagazine,nominalDamagePerAP,theoreticalCycleDamagePerSecond:cycle,grade:null,status:r.status,blockers:[...r.blockers,...r.curveBlockers,...(t?.blockers??[]),...(pistol?[]:['complete_attack_damage_not_established']),...(cycle===null?['timing_model_not_established']:[]),'reviewed_role_benchmarks_and_publication_required'],provenance:{weapon:r.weapon,weaponSha256:r.weaponSha256??null,rootMods:r.template?.includes.map(m=>m.formId)??[],recordHashes:t?.recordHashes??{},relevantOperations:ops.filter(o=>[7,12,28,51,65,77,79,94,106,109].includes(o.property))}};
}
export function evaluateBaseReferences(e:BaseEvidence,cohort:BaseCohort){
 validateCohort(cohort);assertSafeJson(e);requireValid(e.schemaVersion===1&&e.status==='reference-only'&&e.productionEligible===false&&e.version==='1.7.28.16'&&e.sourceSha256==='d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed'&&e.archiveSha256==='e950f3db3fce2dd8c86383c31206d0ac7840f7236bf9ab520261ef07c102b606'&&e.archiveOverrideStatus==='unverified'&&e.schemaSource.commit==='063dd7521543617a84bfb998fe2664d6ed3aa59a'&&e.schemaSource.fo76Blob==='bb9291f21342197a56045a8586374fb5278fb8ce'&&e.schemaSource.commonBlob==='babc72f79b408c8be1909afb4a1c7f5e6c6c0fb5'&&Object.keys(e.snapshotHashes).sort().join(',')==='curv,ench,kywd,mgef,omod,perk,weap'&&Object.entries(SNAPSHOT_PINS).every(([k,v])=>e.snapshotHashes[k]===v)&&e.references.length===27,'Invalid native snapshot scope');
 const byId=new Map(e.references.map(r=>[r.equipmentId,r]));requireValid(byId.size===27&&cohort.records.every(c=>byId.has(c.equipmentId)),'Incomplete or duplicate reference cohort');
 const references=cohort.records.map(c=>calculate(byId.get(c.equipmentId)!,c));
 const coverage=(predicate:(r:typeof references[number])=>boolean)=>{const rows=references.filter(predicate);return {types:rows.length,originalRowsWithReference:rows.reduce((n,r)=>n+r.ownedRecords,0)};};
 const result={schemaVersion:1,status:'reference-only',productionEligible:false,version:e.version,sourceSha256:e.sourceSha256,archiveSha256:e.archiveSha256,archiveOverrideStatus:e.archiveOverrideStatus,schemaSource:e.schemaSource,snapshotHashes:e.snapshotHashes,coverage:{identities:coverage(r=>r.nativeIdentityResolved),templateTraces:coverage(r=>r.templateTraceResolved),exactLinkedCurves:coverage(r=>r.linkedCurvePointSum!==null),unchangedCurveInputs:coverage(r=>r.unchangedCurveInputs),capacityFields:coverage(r=>r.directNativeFields.capacityUnits!==null),apFields:coverage(r=>r.directNativeFields.unroundedAPField!==null),primaryBallisticReference:coverage(r=>r.primaryBallisticReference!==null),nominalAttackDamage:coverage(r=>r.nominalDamagePerAttack!==null),cycleModel:coverage(r=>r.theoreticalCycleDamagePerSecond!==null),reviewedReferenceGrades:0,definitiveOwnedGrades:0,provisionalOwnedGrades:0},references,assumptions:['Exact snapshot and cohort level, native default or linked named template only. No installed mods inferred for owned rows.','Direct fields exclude indirect enchantment/actor-value effects, runtime rounding, conditional effects and unresolved OMOD operations. Not effective stats.','Curve sum is an arithmetic sum of linked points, not total damage per attack. No DNAM fallback added to curves.','Primary ballistic arithmetic extends the single-projectile curve convention without asserting complete attack damage. Only the prior pistol nominal attack model and 10mm timing convention are retained; no charge, spin-up, pellet or core depletion semantics invented.','No live-patch certification, legal configuration approval, calibrated benchmark or grade.']};assertSafeJson(result);return result;
}
