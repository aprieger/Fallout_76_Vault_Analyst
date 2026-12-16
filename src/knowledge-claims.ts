/** Phase 7.2: reviewed, patch-scoped sidecar. Legacy stamps are never promoted. */
import type {Claim, Unit, Status} from './intelligence-types.js';
import {units} from './intelligence-types.js';
import type {Equipment, EquipmentCategory, Legendary} from './knowledge.js';
import {categories,isTimestamp,isDate,isHttpsUrl} from './knowledge.js';
import {assertSafeJson,record,id,strings,finite,requireValid,ordered} from './foundation-validation.js';
import {canonicalJson} from './snapshot-evaluation.js';
import {validateMechanicalModel,type MechanicalModel} from './mechanics.js';
import {normalizeMetric,type Benchmark} from './scoring.js';
import {matchesReviewedNativeReference} from './native-default-references.js';

export type ClaimValue=number|boolean|string|null;
export interface ReviewedClaim extends Claim<ClaimValue>{reviewerId:string|null;reviewedAt:string|null}
export interface EvidenceSource {id:string;url:string;title:string;lineageId:string;kind:'patch_notes'|'controlled_test'|'permitted_game_data'|'community_reference'|'community_opinion';gameVersion:string|null;publishedAt:string;retrievedAt:string;reviewedAt:string|null;reviewerId:string|null;reviewStatus:'pending'|'approved'|'rejected';reuse:'facts-and-links-only'|'licensed'|'permission-required'|'unresolved';methodology:string;rationale:string;synthetic:boolean}
export interface PatchReview {status:'confirmed'|'unconfirmed';gameVersion:string|null;lastKnownVersion:string;lastKnownReleaseAt:string;latestUpdateAt:string;confirmedAt:string|null;sourceIds:string[];rationale:string}
export interface ClaimScope {id:string;category:EquipmentCategory;equipmentId:string|null;effectId:string|null;star:1|2|3|4|null;equipmentSlot:string|null;requiredTags:string[];levelMin:number|null;levelMax:number|null;variantId:string|null;contextId:string;referenceId:string|null;roleId:string|null}
export interface ClaimMethodology {id:string;status:'approved'|'provisional';properties:string[];minimumIndependentSources:number;stageIds:string[];statUnits:Record<string,Unit>;reviewerId:string|null;reviewedAt:string|null;rationale:string}
export interface ConflictResolution {id:string;selectedClaimId:string;supersededClaimIds:string[];sourceIds:string[];reviewerId:string;reviewedAt:string;rationale:string}
export interface CompatibilityException {id:string;specificClaimId:string;generalClaimIds:string[];sourceIds:string[];reviewerId:string;reviewedAt:string;rationale:string}
export interface ScenarioRecord {id:string;status:'provisional'|'verified';purpose:string;assumptions:string[];evidenceIds:string[];reviewerId:string|null;reviewedAt:string|null}
export interface ReviewedMechanicalModel extends MechanicalModel {reviewerId:string;reviewedAt:string;rationale:string}
export interface ReferenceConfiguration {id:string;equipmentId:string;level:number;variantId:string|null;installedModIds:string[];effects:{slot:1|2|3|4;effectId:string}[];intrinsicMechanicIds:string[];legalityClaimId:string;rationale:string}
export interface ReviewedBenchmark extends Benchmark {category:EquipmentCategory;roleId:string;levelMin:number;levelMax:number;equipmentSlot:string|null;scenarioId:string;lowerReferenceId:string;upperReferenceId:string;lowerClaimId:string;upperClaimId:string;rationale:string;reviewerId:string;reviewedAt:string}
export interface KnowledgeBundle {
 sources:{schemaVersion:1;revision:string;publicationAsOf:string;maxAgeDays:number;patch:PatchReview;records:EvidenceSource[]};
 claims:{schemaVersion:1;revision:string;scopes:ClaimScope[];methodologies:ClaimMethodology[];records:ReviewedClaim[];historicalRecords:ReviewedClaim[];resolutions:ConflictResolution[];compatibilityExceptions:CompatibilityException[]};
 candidates:{schemaVersion:1;revision:string;records:ReviewedClaim[]};
 mechanics:{schemaVersion:1;revision:string;records:ReviewedMechanicalModel[]};
 scenarios:{schemaVersion:1;revision:string;records:ScenarioRecord[]};
 benchmarks:{schemaVersion:1;revision:string;references:ReferenceConfiguration[];records:ReviewedBenchmark[]};
}
export interface CatalogRegistry {equipment:Equipment[];effects:Legendary[]}
// Finite property registry; extending it requires review and tests. A patch fact is not a complete formula.
const numeric=(unit:Unit,min=0,max=Number.MAX_VALUE)=>({kind:'number' as const,unit,min,max});
const boolean={kind:'boolean' as const,unit:null};
export const claimProperties={
 damage:numeric('damage'),resistance:numeric('resistance'),attack_rate:numeric('attacks_per_second'),charge_time:numeric('seconds'),reload_time:numeric('seconds'),magazine_capacity:numeric('count'),projectile_count:numeric('count'),ap_cost:numeric('ap'),range:numeric('distance'),weight:numeric('weight'),
 startup_time:numeric('seconds'),cycle_time:numeric('seconds'),tick_damage:numeric('damage'),tick_rate:numeric('ticks_per_second'),active_time:numeric('seconds'),recovery_time:numeric('seconds'),sustained_dps:numeric('damage_per_second'),
 damage_bonus:numeric('damage',-Number.MAX_VALUE),damage_multiplier:numeric('ratio'),resistance_bonus:numeric('resistance',-Number.MAX_VALUE),ap_multiplier:numeric('ratio'),magazine_capacity_multiplier:numeric('ratio'),
 full_bonus_health_pct:numeric('pct_points',0,100),damage_reduction_cap_fraction:numeric('ratio',0,1),full_bonus_max_health_count:numeric('count'),max_health_bonus_cap:numeric('count'),health_threshold_inclusive:boolean,frozen_target_damage_bonus_pct:numeric('pct_points'),cryo_damage_bonus_pct:numeric('pct_points'),fire_damage_bonus_pct:numeric('pct_points'),poison_damage_bonus_pct:numeric('pct_points'),radiation_damage_bonus_pct:numeric('pct_points'),proc_probability:numeric('ratio',0,1),reduction_fraction:numeric('ratio',0,1),
 charge_time_reduction_applies:boolean,compatibility:boolean,configuration_legal:boolean,optimization_population_complete:boolean,intrinsic_mechanics_known:boolean,stacking_known:boolean,activation_known:boolean,trade_eligible:boolean,learning_eligible:boolean,scrip_eligible:boolean,sell_eligible:boolean,utility_mechanics_known:boolean
} as const;
const statuses:Status[]=['verified','partial','provisional','conflicting','stale','unknown','not_applicable'];
const inList=(x:unknown,list:readonly unknown[])=>list.includes(x);
const nullableId=(x:unknown)=>x===null||id(x);
const positiveInt=(x:unknown):x is number=>Number.isSafeInteger(x)&&Number(x)>0;
const when=(s:string)=>Date.parse(s);
const before=(a:string,b:string)=>when(a)<=when(b);
const within=(a:string,b:string,days:number)=>before(a,b)&&when(b)-when(a)<=days*86400000;
const stableCompare=(a:string,b:string)=>a<b?-1:a>b?1:0;
const identifier=(v:unknown):v is string=>typeof v==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,159}$/.test(v)&&id(v);
export const roleIds=['general-ranged','vats-ranged','free-aim-heavy','melee','explosive','regular-armor','power-armor','specialized-utility'] as const;
function exactKeys(value:unknown,keys:string,label:string){requireValid(record(value)&&Object.keys(value).length===keys.split(' ').length&&keys.split(' ').every(k=>Object.hasOwn(value,k)),'Unexpected/missing fields: '+label);}
const index=<T extends {id:string}>(list:T[],label:string):Map<string,T>=>{requireValid(Array.isArray(list)&&list.length<=10000,'Invalid '+label+' array');const m=new Map<string,T>();for(const x of list){requireValid(record(x)&&(['equipment','effect'].includes(label)?id(x.id):identifier(x.id))&&!m.has(x.id),'Invalid/duplicate '+label+' ID');m.set(x.id,x);}return m;};
const key=(c:ReviewedClaim)=>canonicalJson([c.subjectId,c.property,c.scopeId,c.gameVersion]);
const scopeKey=(s:ClaimScope)=>{const {id:_id,...rest}=s;return canonicalJson({...rest,requiredTags:[...s.requiredTags].sort()});};
function reviewFields(x:{reviewerId:string|null;reviewedAt:string|null},approved:boolean,asOf:string){requireValid((x.reviewerId===null&&x.reviewedAt===null&&!approved)||(id(x.reviewerId)&&isTimestamp(x.reviewedAt)&&before(x.reviewedAt,asOf)),'Invalid review attribution/date');}
function verifyValue(c:ReviewedClaim){requireValid(Object.hasOwn(claimProperties,c.property),'Unsupported claim property');const p=claimProperties[c.property as keyof typeof claimProperties];requireValid(c.unit===p.unit,'Claim unit mismatch');if(c.value===null){requireValid(!['verified'].includes(c.status),'Verified claim cannot be null');return;}if(p.kind==='number'){requireValid(finite(c.value)&&c.value>=p.min&&c.value<=p.max,'Invalid numeric claim value');if(p.unit==='count')requireValid(Number.isSafeInteger(c.value),'Count must be integral');}else requireValid(typeof c.value==='boolean','Invalid Boolean claim value');}

/** Full structural, reference and release-time validation. Test-only synthetic mode is never used by the publisher. */
export function validateKnowledgeBundle(bundle:KnowledgeBundle,registry:CatalogRegistry,mode:'production'|'synthetic'='production'):void{
 assertSafeJson(bundle);exactKeys(bundle,'sources claims candidates mechanics scenarios benchmarks','bundle');requireValid(mode==='production'||mode==='synthetic','Invalid validation mode');
 for(const dataset of Object.values(bundle))requireValid(record(dataset)&&dataset.schemaVersion===1&&id(dataset.revision),'Invalid dataset envelope');
 const {sources,claims,candidates,mechanics,scenarios,benchmarks}=bundle;
 exactKeys(sources,'schemaVersion revision publicationAsOf maxAgeDays patch records','sources');exactKeys(claims,'schemaVersion revision scopes methodologies records historicalRecords resolutions compatibilityExceptions','claims');exactKeys(candidates,'schemaVersion revision records','candidates');exactKeys(mechanics,'schemaVersion revision records','mechanics');exactKeys(scenarios,'schemaVersion revision records','scenarios');exactKeys(benchmarks,'schemaVersion revision references records','benchmarks');
 const asOf=sources.publicationAsOf;requireValid(isTimestamp(asOf)&&positiveInt(sources.maxAgeDays)&&sources.maxAgeDays<=365,'Invalid publication clock/freshness');
 const equipment=index(registry.equipment,'equipment'),effects=index(registry.effects,'effect');
 const sourceMap=index(sources.records,'source'),scopeMap=index(claims.scopes,'scope'),methodMap=index(claims.methodologies,'methodology'),scenarioMap=index(scenarios.records,'scenario'),referenceMap=index(benchmarks.references,'reference');
 const urls=new Map<string,string>();
 for(const s of sources.records){
  exactKeys(s,'id url title lineageId kind gameVersion publishedAt retrievedAt reviewedAt reviewerId reviewStatus reuse methodology rationale synthetic','source');
  requireValid(isHttpsUrl(s.url)&&id(s.title)&&identifier(s.lineageId)&&inList(s.kind,['patch_notes','controlled_test','permitted_game_data','community_reference','community_opinion'])&&nullableId(s.gameVersion)&&isDate(s.publishedAt)&&isTimestamp(s.retrievedAt)&&before(s.publishedAt,s.retrievedAt)&&before(s.retrievedAt,asOf)&&inList(s.reviewStatus,['pending','approved','rejected'])&&inList(s.reuse,['facts-and-links-only','licensed','permission-required','unresolved'])&&id(s.methodology)&&id(s.rationale)&&typeof s.synthetic==='boolean','Invalid evidence source');
  requireValid(mode==='synthetic'||!s.synthetic,'Synthetic source cannot enter production knowledge');reviewFields(s,s.reviewStatus==='approved',asOf);
  if(s.reviewedAt!==null)requireValid(before(s.retrievedAt,s.reviewedAt),'Review predates retrieval');
  if(s.reviewStatus==='approved')requireValid(s.reuse==='facts-and-links-only'||s.reuse==='licensed','Approved source has unresolved reuse');
  const url=new URL(s.url);url.hash='';url.search='';const normalized=url.href.replace(/\/$/,'');const old=urls.get(normalized);requireValid(!old||old===s.lineageId,'Same source URL cannot assert independent lineage');urls.set(normalized,s.lineageId);
 }
 const p=sources.patch;exactKeys(p,'status gameVersion lastKnownVersion lastKnownReleaseAt latestUpdateAt confirmedAt sourceIds rationale','patch');requireValid(record(p)&&inList(p.status,['confirmed','unconfirmed'])&&nullableId(p.gameVersion)&&id(p.lastKnownVersion)&&isDate(p.lastKnownReleaseAt)&&isDate(p.latestUpdateAt)&&before(p.lastKnownReleaseAt,p.latestUpdateAt)&&before(p.latestUpdateAt,asOf)&&strings(p.sourceIds)&&p.sourceIds.length>0&&p.sourceIds.every(x=>sourceMap.has(x))&&id(p.rationale),'Invalid patch review');
 if(p.status==='confirmed')requireValid(id(p.gameVersion)&&isTimestamp(p.confirmedAt)&&before(p.latestUpdateAt,p.confirmedAt)&&within(p.confirmedAt,asOf,sources.maxAgeDays)&&p.sourceIds.some(x=>{const s=sourceMap.get(x)!;return s.reviewStatus==='approved'&&s.kind==='patch_notes'&&s.gameVersion===p.gameVersion&&s.publishedAt>=p.latestUpdateAt&&s.reviewedAt!==null&&before(s.reviewedAt,p.confirmedAt!);}), 'Current patch is not supported by reviewed evidence');
 else requireValid(p.gameVersion===null&&p.confirmedAt===null,'Unconfirmed patch must remain unknown');
 for(const m of claims.methodologies){exactKeys(m,'id status properties minimumIndependentSources stageIds statUnits reviewerId reviewedAt rationale','methodology');requireValid(inList(m.status,['approved','provisional'])&&strings(m.properties)&&m.properties.length>0&&m.properties.every(x=>Object.hasOwn(claimProperties,x))&&positiveInt(m.minimumIndependentSources)&&m.minimumIndependentSources<=10&&strings(m.stageIds)&&m.stageIds.every(identifier)&&record(m.statUnits)&&Object.entries(m.statUnits).every(([k,u])=>Object.hasOwn(claimProperties,k)&&claimProperties[k as keyof typeof claimProperties].unit===u&&units.includes(u))&&(m.stageIds.length===0)===(Object.keys(m.statUnits).length===0)&&id(m.rationale),'Invalid claim methodology');reviewFields(m,m.status==='approved',asOf);}
 const seenScopes=new Set<string>();
 for(const s of claims.scopes){
  exactKeys(s,'id category equipmentId effectId star equipmentSlot requiredTags levelMin levelMax variantId contextId referenceId roleId','scope');
  requireValid(categories.includes(s.category)&&nullableId(s.equipmentId)&&nullableId(s.effectId)&&nullableId(s.equipmentSlot)&&strings(s.requiredTags)&&nullableId(s.variantId)&&id(s.contextId)&&(s.contextId==='general'||scenarioMap.has(s.contextId))&&nullableId(s.referenceId)&&(s.roleId===null||inList(s.roleId,roleIds)),'Invalid claim scope');
  requireValid((s.levelMin===null&&s.levelMax===null)||(positiveInt(s.levelMin)&&positiveInt(s.levelMax)&&s.levelMin<=s.levelMax),'Invalid scope level band');
  const e=s.equipmentId===null?undefined:equipment.get(s.equipmentId);const f=s.effectId===null?undefined:effects.get(s.effectId);
  requireValid((s.equipmentId===null||e?.category===s.category)&&(s.effectId===null?s.star===null:!!f&&f.categories.includes(s.category)&&f.star===s.star)&&!!(e||f),'Unknown or incompatible scope subject/category/star');
  if(e){requireValid(s.equipmentSlot===e.slot&&s.requiredTags.every(t=>e.tags.includes(t))&&(!f||!f.tags.length||f.tags.some(t=>e.tags.includes(t))),'Scope contradicts equipment slot/tags');if(s.variantId!==null)requireValid(Object.values(e.configurations).includes(s.variantId),'Unknown scope variant');}
  else {requireValid(s.variantId===null&&s.requiredTags.every(t=>registry.equipment.some(e=>e.category===s.category&&e.tags.includes(t)))&&(s.equipmentSlot===null||registry.equipment.some(e=>e.category===s.category&&e.slot===s.equipmentSlot)),'Unsupported general effect scope');}
  if(s.referenceId!==null){const r=referenceMap.get(s.referenceId);requireValid(r&&s.equipmentId===r.equipmentId&&s.levelMin===r.level&&s.levelMax===r.level&&s.variantId===r.variantId&&(!f||r.effects.some(x=>x.effectId===f.id&&x.slot===s.star)),'Reference scope mismatch');}
  const k=scopeKey(s);requireValid(!seenScopes.has(k),'Duplicate semantic scope');seenScopes.add(k);
 }
 const active=index(claims.records,'published claim'),history=index(claims.historicalRecords,'historical claim'),pending=index(candidates.records,'candidate');const all=index([...claims.records,...claims.historicalRecords,...candidates.records],'claim');
 for(const c of all.values()){
  exactKeys(c,'id subjectId property value unit scopeId gameVersion verifiedAt status sourceIds lineageIds methodologyId rationale reviewStatus dependencyIds reviewerId reviewedAt','claim');
  const s=scopeMap.get(c.scopeId),m=methodMap.get(c.methodologyId);
  requireValid(s&&m&&m.properties.includes(c.property)&&(c.subjectId===s.equipmentId||c.subjectId===s.effectId)&&id(c.gameVersion)&&id(c.rationale)&&inList(c.status,statuses)&&inList(c.reviewStatus,['pending','approved','rejected'])&&strings(c.sourceIds)&&c.sourceIds.every(x=>sourceMap.has(x))&&strings(c.lineageIds)&&strings(c.dependencyIds)&&(c.verifiedAt===null||isTimestamp(c.verifiedAt)),'Invalid claim/reference');verifyValue(c);
  const equipmentProperties=['damage','resistance','attack_rate','charge_time','reload_time','magazine_capacity','projectile_count','ap_cost','range','weight','startup_time','cycle_time','tick_damage','tick_rate','active_time','recovery_time','sustained_dps','configuration_legal','optimization_population_complete','intrinsic_mechanics_known'];
  if(equipmentProperties.includes(c.property))requireValid(c.subjectId===s.equipmentId,'Equipment metric requires equipment subject');
  if(c.property==='configuration_legal')requireValid(s.referenceId!==null,'Legality claim requires an exact reference configuration');
  if(c.property==='optimization_population_complete')requireValid(s.category==='weapon'&&s.referenceId!==null&&s.contextId!=='general'&&s.roleId!==null&&s.effectId===null,'Optimization completeness claim requires exact weapon and review scope');
  if(active.has(c.id)&&equipmentProperties.includes(c.property)&&c.property!=='intrinsic_mechanics_known')requireValid(s.levelMin!==null&&s.levelMax!==null,'Published equipment metric requires a level scope');
  if(c.property==='compatibility'||['full_bonus_health_pct','damage_reduction_cap_fraction','full_bonus_max_health_count','max_health_bonus_cap','health_threshold_inclusive','frozen_target_damage_bonus_pct','cryo_damage_bonus_pct','fire_damage_bonus_pct','poison_damage_bonus_pct','radiation_damage_bonus_pct','proc_probability','charge_time_reduction_applies','magazine_capacity_multiplier'].includes(c.property))requireValid(c.subjectId===s.effectId,'Effect property requires effect subject');
  requireValid(canonicalJson(c.lineageIds.slice().sort())===canonicalJson(ordered(c.sourceIds.map(x=>sourceMap.get(x)!.lineageId))),'Claim lineage does not match source registry');
  reviewFields(c,c.reviewStatus==='approved',asOf);if(c.verifiedAt!==null)requireValid(before(c.verifiedAt,asOf),'Claim verification in future');
  if(pending.has(c.id)){requireValid((c.reviewStatus==='pending'||c.reviewStatus==='rejected')&&c.status!=='verified','Candidate cannot assert approved/verified status');continue;}
  requireValid(c.reviewStatus==='approved'&&m.status==='approved'&&c.verifiedAt!==null&&c.value!==null&&c.reviewedAt!==null&&before(c.verifiedAt,c.reviewedAt)&&c.sourceIds.length>0&&m.reviewedAt!==null&&before(m.reviewedAt,c.reviewedAt),'Published claim lacks approved method/review');
  requireValid(c.sourceIds.every(x=>{const s=sourceMap.get(x)!;return s.reviewStatus==='approved'&&s.gameVersion===c.gameVersion&&s.kind!=='community_opinion'&&s.reviewedAt!==null&&before(s.publishedAt,c.verifiedAt!)&&before(s.reviewedAt,c.reviewedAt!);})&&c.lineageIds.length>=m.minimumIndependentSources,'Published claim lacks current-scope independent evidence');
  if(active.has(c.id))requireValid(c.status==='verified'&&p.status==='confirmed'&&c.gameVersion===p.gameVersion&&within(c.verifiedAt,asOf,sources.maxAgeDays)&&when(c.verifiedAt)>=when(p.latestUpdateAt),'Published claim is stale, unverified or wrong patch');
  else requireValid(c.status==='verified'||c.status==='stale','Historical claim must retain reviewed evidence');
 }
 const done=new Set<string>(),visiting=new Set<string>();function visit(k:string,depth=0){requireValid(depth<=128&&!visiting.has(k),'Claim dependency cycle/depth');if(done.has(k))return;const c=all.get(k);requireValid(c,'Unresolved claim dependency');visiting.add(k);for(const d of c.dependencyIds)visit(d,depth+1);visiting.delete(k);done.add(k);}for(const c of all.values())visit(c.id);
 const groups=new Map<string,ReviewedClaim[]>();for(const c of claims.records){const k=key(c),g=groups.get(k)??[];g.push(c);groups.set(k,g);}
 const resolutions=index(claims.resolutions,'resolution'),suppressed=new Set<string>(),resolvedGroups=new Set<string>();
 for(const r of resolutions.values()){
  exactKeys(r,'id selectedClaimId supersededClaimIds sourceIds reviewerId reviewedAt rationale','resolution');
  const selected=active.get(r.selectedClaimId);requireValid(selected&&strings(r.supersededClaimIds)&&r.supersededClaimIds.length>0&&strings(r.sourceIds)&&r.sourceIds.length>0&&id(r.rationale)&&id(r.reviewerId)&&isTimestamp(r.reviewedAt)&&before(r.reviewedAt,asOf),'Invalid conflict resolution');
  const k=key(selected),g=groups.get(k)!;requireValid(!resolvedGroups.has(k)&&new Set(g.map(c=>canonicalJson([c.value,c.unit]))).size>1,'Resolution requires a real unresolved conflict');
  requireValid(canonicalJson(r.supersededClaimIds.slice().sort())===canonicalJson(g.filter(c=>c.id!==selected.id).map(c=>c.id).sort())&&r.sourceIds.every(x=>{const s=sourceMap.get(x);return s?.reviewStatus==='approved'&&s.gameVersion===selected.gameVersion&&s.kind!=='community_opinion'&&s.reviewedAt!==null&&before(s.reviewedAt,r.reviewedAt);})&&g.every(c=>c.reviewedAt!==null&&before(c.reviewedAt,r.reviewedAt)),'Resolution must explicitly cover the conflicting group with reviewed evidence');
  resolvedGroups.add(k);for(const x of r.supersededClaimIds)suppressed.add(x);
 }
 for(const [k,g] of groups)requireValid(new Set(g.map(c=>canonicalJson([c.value,c.unit]))).size<=1||resolvedGroups.has(k),'Conflicting published claims require explicit resolution');
 for(const c of claims.records)if(!suppressed.has(c.id))requireValid(c.dependencyIds.every(x=>active.has(x)&&!suppressed.has(x)),'Current claim depends on unpublished, historical or superseded claim');
 const usable=(x:string)=>active.has(x)&&!suppressed.has(x);
 // Specific rules may override broader opposite permissions only by reviewed explicit declaration.
 const exceptionIds=new Set<string>();for(const x of index(claims.compatibilityExceptions,'compatibility exception').values()){
  exactKeys(x,'id specificClaimId generalClaimIds sourceIds reviewerId reviewedAt rationale','compatibility exception');
  const c=active.get(x.specificClaimId),s=c?scopeMap.get(c.scopeId):undefined;
  requireValid(c&&usable(c.id)&&c.property==='compatibility'&&s&&s.equipmentId!==null&&s.effectId!==null&&!exceptionIds.has(c.id)&&strings(x.generalClaimIds)&&x.generalClaimIds.length>0&&strings(x.sourceIds)&&x.sourceIds.length>0&&id(x.reviewerId)&&isTimestamp(x.reviewedAt)&&before(x.reviewedAt,asOf)&&id(x.rationale),'Invalid compatibility exception');
  requireValid(c.reviewedAt!==null&&before(c.reviewedAt,x.reviewedAt)&&x.sourceIds.every(id=>{const source=sourceMap.get(id);return source?.reviewStatus==='approved'&&source.kind!=='community_opinion'&&source.gameVersion===c.gameVersion&&source.reviewedAt!==null&&before(source.reviewedAt,x.reviewedAt);}), 'Compatibility exception lacks reviewed evidence');
  for(const gId of x.generalClaimIds){const g=active.get(gId),b=g?scopeMap.get(g.scopeId):undefined;requireValid(g&&usable(g.id)&&g.property==='compatibility'&&g.subjectId===c.subjectId&&g.value!==c.value&&g.reviewedAt!==null&&before(g.reviewedAt,x.reviewedAt)&&b&&b.equipmentId===null&&b.effectId===s.effectId&&b.category===s.category&&b.star===s.star&&(b.equipmentSlot===null||b.equipmentSlot===s.equipmentSlot)&&b.requiredTags.every(t=>equipment.get(s.equipmentId!)!.tags.includes(t))&&(b.levelMin===null||s.levelMin!==null&&s.levelMax!==null&&b.levelMax!==null&&s.levelMin>=b.levelMin&&s.levelMax<=b.levelMax)&&b.variantId===null&&(b.contextId==='general'||b.contextId===s.contextId)&&b.referenceId===null&&(b.roleId===null||b.roleId===s.roleId),'Exception is not a scoped subset of opposing general rule');}
  exceptionIds.add(c.id);
 }
 for(const s of scenarios.records){exactKeys(s,'id status purpose assumptions evidenceIds reviewerId reviewedAt','scenario');requireValid(inList(s.status,['provisional','verified'])&&id(s.purpose)&&strings(s.assumptions)&&strings(s.evidenceIds)&&s.evidenceIds.every(x=>all.has(x)),'Invalid scenario');reviewFields(s,s.status==='verified',asOf);if(s.status==='verified')requireValid(s.evidenceIds.length>0&&s.evidenceIds.every(x=>usable(x)&&scopeMap.get(active.get(x)!.scopeId)?.contextId===s.id&&before(active.get(x)!.reviewedAt!,s.reviewedAt!)),'Unverified scenario evidence');}
 const referenceKeys=new Set<string>();for(const ref of benchmarks.references){exactKeys(ref,'id equipmentId level variantId installedModIds effects intrinsicMechanicIds legalityClaimId rationale','reference');const e=equipment.get(ref.equipmentId);const legal=active.get(ref.legalityClaimId);requireValid(e&&positiveInt(ref.level)&&nullableId(ref.variantId)&&(ref.variantId===null?Object.keys(e.configurations).length===0:Object.values(e.configurations).includes(ref.variantId))&&strings(ref.installedModIds)&&(ref.installedModIds.length===0||(e.category==='weapon'&&legal&&matchesReviewedNativeReference(ref,legal,sources.records,legal.gameVersion,mode==='synthetic')))&&strings(ref.intrinsicMechanicIds)&&ref.intrinsicMechanicIds.length===0&&Array.isArray(ref.effects)&&ref.effects.length<=4&&ref.effects.every((x,i)=>{exactKeys(x,'slot effectId','reference effect');const f=effects.get(x.effectId);return x.slot===i+1&&f?.star===x.slot&&f.categories.includes(e.category)&&f.status==='active'&&(!f.tags.length||f.tags.some(t=>e.tags.includes(t)));})&&id(ref.rationale)&&legal&&usable(legal.id)&&legal.property==='configuration_legal'&&legal.subjectId===e.id&&legal.value===true&&scopeMap.get(legal.scopeId)?.referenceId===ref.id,'Unverified/invalid benchmark reference configuration');const k=canonicalJson([ref.equipmentId,ref.level,ref.variantId,ref.installedModIds,ref.effects,ref.intrinsicMechanicIds]);requireValid(!referenceKeys.has(k),'Duplicate benchmark reference configuration');referenceKeys.add(k);}
 index(benchmarks.records,'benchmark');const benchmarkKeys=new Set<string>();for(const b of benchmarks.records){
  exactKeys(b,'id contextId methodologyId gameVersion metric unit lower upper direction evidenceIds status category roleId levelMin levelMax equipmentSlot scenarioId lowerReferenceId upperReferenceId lowerClaimId upperClaimId rationale reviewerId reviewedAt','benchmark');
  const s=scenarioMap.get(b.scenarioId),l=referenceMap.get(b.lowerReferenceId),u=referenceMap.get(b.upperReferenceId),lc=active.get(b.lowerClaimId),uc=active.get(b.upperClaimId),method=methodMap.get(b.methodologyId);
  requireValid(categories.includes(b.category)&&inList(b.roleId,roleIds)&&positiveInt(b.levelMin)&&positiveInt(b.levelMax)&&b.levelMax>=b.levelMin&&nullableId(b.equipmentSlot)&&s?.status==='verified'&&b.contextId===s.id&&p.status==='confirmed'&&b.gameVersion===p.gameVersion&&method?.status==='approved'&&l&&u&&lc&&uc&&l.id!==u.id&&lc.id!==uc.id&&usable(lc.id)&&usable(uc.id)&&id(b.rationale)&&id(b.reviewerId)&&isTimestamp(b.reviewedAt)&&before(b.reviewedAt,asOf)&&strings(b.evidenceIds)&&b.evidenceIds.includes(lc.id)&&b.evidenceIds.includes(uc.id)&&b.evidenceIds.includes(l.legalityClaimId)&&b.evidenceIds.includes(u.legalityClaimId)&&s.evidenceIds.every(x=>b.evidenceIds.includes(x))&&b.evidenceIds.every(x=>usable(x)&&before(active.get(x)!.reviewedAt!,b.reviewedAt))&&before(s.reviewedAt!,b.reviewedAt)&&before(method.reviewedAt!,b.reviewedAt),'Invalid benchmark scope/evidence');
  for(const [r,c,v] of [[l,lc,b.lower],[u,uc,b.upper]] as const){const e=equipment.get(r.equipmentId)!;const sc=scopeMap.get(c.scopeId)!;requireValid(e.category===b.category&&e.slot===b.equipmentSlot&&r.level>=b.levelMin&&r.level<=b.levelMax&&c.value===v&&c.unit===b.unit&&c.property===b.metric&&c.methodologyId===b.methodologyId&&sc.referenceId===r.id&&sc.contextId===b.contextId&&sc.roleId===b.roleId,'Benchmark anchor scope/value mismatch');}
  normalizeMetric(b.lower,b.unit,b,{contextId:b.contextId,methodologyId:b.methodologyId,gameVersion:b.gameVersion});const bk=canonicalJson([b.category,b.roleId,b.levelMin,b.levelMax,b.equipmentSlot,b.scenarioId,b.metric,b.methodologyId,b.gameVersion]);requireValid(!benchmarkKeys.has(bk),'Duplicate benchmark group');benchmarkKeys.add(bk);
 }
 index(mechanics.records.map(m=>({id:m.revision})),'mechanical model revision');const modelKeys=new Set<string>();for(const m of mechanics.records){exactKeys(m,'schemaVersion revision gameVersion scopeId methodologyId stageIds statUnits conditions claims rules reviewerId reviewedAt rationale','mechanical model');const method=methodMap.get(m.methodologyId);reviewFields(m,true,asOf);requireValid(id(m.rationale)&&method&&canonicalJson(method.stageIds)===canonicalJson(m.stageIds)&&canonicalJson(method.statUnits)===canonicalJson(m.statUnits)&&before(method.reviewedAt!,m.reviewedAt),'Unreviewed stage/stat registry');requireValid(p.status==='confirmed'&&m.gameVersion===p.gameVersion&&scopeMap.has(m.scopeId)&&methodMap.get(m.methodologyId)?.status==='approved'&&id(m.revision),'Unverified mechanical model scope');const k=canonicalJson([m.scopeId,m.methodologyId]);requireValid(!modelKeys.has(k),'Duplicate mechanical model scope/method');modelKeys.add(k);
  // Every model parameter must be an exact published claim, not a parallel unreviewed copy.
  for(const c of m.claims){const original=active.get(c.id);requireValid(original&&usable(c.id)&&finite(original.value)&&before(original.reviewedAt!,m.reviewedAt),'Model claim not published');const {reviewerId:_reviewer,reviewedAt:_reviewed,...plain}=original;requireValid(canonicalJson(c)===canonicalJson(plain),'Mechanical model claim differs from reviewed record');}
  // Multi-star weapon models may compose independently reviewed effect claims only within the
  // same exact reference, context, role, level, variant, category and tag scope. The actual claim
  // records retain their original IDs/scopes; no cross-roll or general-scope copying is allowed.
  const primary=scopeMap.get(m.scopeId)!;const claimScopeIds=ordered([m.scopeId,...m.claims.map(c=>c.scopeId)]);
  const signature=(s:ClaimScope)=>canonicalJson([s.category,s.equipmentId,s.equipmentSlot,[...s.requiredTags].sort(),s.levelMin,s.levelMax,s.variantId,s.contextId,s.referenceId,s.roleId]);
  if(claimScopeIds.length>1){requireValid(primary.category==='weapon'&&primary.equipmentId!==null&&primary.referenceId!==null&&primary.levelMin!==null&&primary.levelMin===primary.levelMax&&primary.contextId!=='general'&&primary.roleId!==null&&claimScopeIds.length<=5,'Multi-effect model requires exact weapon reference scope');
   for(const c of m.claims.filter(c=>c.scopeId!==m.scopeId)){const sub=scopeMap.get(c.scopeId);requireValid(sub&&sub.effectId!==null&&c.subjectId===sub.effectId&&signature(primary)===signature(sub),'Mechanical claim sub-scope does not match exact weapon configuration');}}
  const conditionFields=(c:unknown)=>{requireValid(record(c),'Invalid model condition');switch(c.op){case 'all':case 'any':exactKeys(c,'op children','condition');requireValid(Array.isArray(c.children),'Invalid child conditions');for(const child of c.children)conditionFields(child);break;case 'not':exactKeys(c,'op child','condition');conditionFields(c.child);break;case 'hasTag':exactKeys(c,'op tag','condition');break;default:exactKeys(c,'op key value','condition');}};
  for(const c of m.conditions){exactKeys(c,'id condition','condition entry');conditionFields(c.condition);}
  for(const r of m.rules)exactKeys(r,'id subjectId targetStat conditionId parameterClaimId operation stageId stackingGroup stackingPolicy limitClaimId evidenceIds','modifier rule');
  validateMechanicalModel(m,{gameVersion:m.gameVersion,scopeId:m.scopeId,methodologyId:m.methodologyId,asOf,maxAgeDays:sources.maxAgeDays,sourceIds:[...sourceMap.keys()],subjectIds:[...equipment.keys(),...effects.keys()],claimScopeIds});
 }
 if(mode==='production')requireValid(![...all.keys(),...scopeMap.keys(),...methodMap.keys(),...sourceMap.keys(),...referenceMap.keys()].some(x=>x.startsWith('synthetic-')||x.startsWith('synthetic:')),'Synthetic identifiers cannot enter production knowledge');
}

export interface ClaimProjection {id:string;status:Status;usable:boolean;reasons:string[];independentSourceCount:number;claim:ReviewedClaim}
/** Patch mismatch/unknown impact stales all current claims, including transitive dependencies. History remains queryable. */
export function projectClaims(bundle:KnowledgeBundle,registry:CatalogRegistry,asOf:string,gameVersion:string|null,mode:'production'|'synthetic'='production'):ClaimProjection[]{
 validateKnowledgeBundle(bundle,registry,mode);requireValid(isTimestamp(asOf)&&nullableId(gameVersion),'Invalid claim projection context');
 const all=new Map([...bundle.claims.records,...bundle.claims.historicalRecords,...bundle.candidates.records].map(c=>[c.id,c]));const active=new Set(bundle.claims.records.map(c=>c.id));const suppressed=new Set(bundle.claims.resolutions.flatMap(r=>r.supersededClaimIds));const cached=new Map<string,ClaimProjection>();
 function project(k:string):ClaimProjection{const old=cached.get(k);if(old)return old;const c=all.get(k)!;const reasons:string[]=[];let status=c.status;
  if(suppressed.has(k)){status='conflicting';reasons.push('explicitly_superseded');}
  else if(!active.has(k)){status=c.reviewStatus==='approved'?'stale':c.reviewStatus==='rejected'?'unknown':'provisional';reasons.push(c.reviewStatus==='approved'?'historical_only':'not_published');}
  else if(!gameVersion||bundle.sources.patch.status!=='confirmed'||gameVersion!==bundle.sources.patch.gameVersion||c.gameVersion!==gameVersion||c.verifiedAt===null||!within(c.verifiedAt,asOf,bundle.sources.maxAgeDays)||c.reviewedAt===null||!before(c.reviewedAt,asOf)||!before(bundle.sources.publicationAsOf,asOf)||bundle.sources.patch.confirmedAt===null||!within(bundle.sources.patch.confirmedAt,asOf,bundle.sources.maxAgeDays)){status='stale';reasons.push('patch_or_freshness_unresolved');}
  else if(c.dependencyIds.some(d=>!project(d).usable)){status='stale';reasons.push('dependency_unavailable');}
  const result={id:k,status,usable:active.has(k)&&status==='verified'&&!reasons.length,reasons,independentSourceCount:c.lineageIds.length,claim:structuredClone(c)};cached.set(k,result);return result;
 }
 return [...all.keys()].sort(stableCompare).map(project);
}
/** Exact scope only; no implicit category expansion, stale fallback or averaging. */
export function resolvePublishedClaim(projection:readonly ClaimProjection[],subjectId:string,property:string,scopeId:string):{status:Status;value:ClaimValue;unit:Unit|null;evidenceIds:string[];sourceIds:string[];lineageIds:string[]}{
 const matching=projection.filter(x=>x.claim.subjectId===subjectId&&x.claim.property===property&&x.claim.scopeId===scopeId);const usable=matching.filter(x=>x.usable);
 if(!usable.length)return {status:matching.some(x=>x.status==='stale')?'stale':matching.some(x=>x.status==='conflicting')?'conflicting':'unknown',value:null,unit:null,evidenceIds:ordered(matching.map(x=>x.id)),sourceIds:ordered(matching.flatMap(x=>x.claim.sourceIds)),lineageIds:ordered(matching.flatMap(x=>x.claim.lineageIds))};
 const conflict=new Set(usable.map(x=>canonicalJson([x.claim.value,x.claim.unit]))).size>1;
 return {status:conflict?'conflicting':'verified',value:conflict?null:usable[0].claim.value,unit:conflict?null:usable[0].claim.unit,evidenceIds:ordered(usable.map(x=>x.id)),sourceIds:ordered(usable.flatMap(x=>x.claim.sourceIds)),lineageIds:ordered(usable.flatMap(x=>x.claim.lineageIds))};
}

export interface ScopedCompatibility {status:'compatible'|'incompatible'|'unknown';conflict:boolean;evidenceIds:string[];sourceIds:string[];reasons:string[]}
/** Reviewed sidecar compatibility only; does not replace the legacy catalog/evaluator policy. */
export function resolveScopedCompatibility(bundle:KnowledgeBundle,projection:readonly ClaimProjection[],equipment:Equipment|undefined,effect:Legendary|undefined,slot:number,context:{level:number|null;variantId:string|null;contextId:string|null;referenceId:string|null;roleId?:string|null}):ScopedCompatibility{
 const no=(reason:string):ScopedCompatibility=>({status:'unknown',conflict:false,evidenceIds:[],sourceIds:[],reasons:[reason]});
 if(!equipment||!effect)return no('identity_unresolved');
 if(![1,2,3,4].includes(slot)||slot!==effect.star||!effect.categories.includes(equipment.category))return {...no('catalog_category_or_slot_contradiction'),status:'incompatible'};
 if(effect.tags.length&&!effect.tags.some(t=>equipment.tags.includes(t)))return no('subtype_unresolved');
 if(effect.status==='retired'||effect.status==='legacy')return no('legacy_effect_current_eligibility_unknown');
 const scopes=new Map(bundle.claims.scopes.map(s=>[s.id,s]));const relevant:ClaimProjection[]=[],uncertain:ClaimProjection[]=[];
 for(const p of projection.filter(p=>p.usable&&p.claim.property==='compatibility'&&p.claim.subjectId===effect.id)){
  const s=scopes.get(p.claim.scopeId)!;if(s.category!==equipment.category||s.effectId!==effect.id||s.star!==slot||s.equipmentId!==null&&s.equipmentId!==equipment.id||s.equipmentSlot!==null&&s.equipmentSlot!==equipment.slot||!s.requiredTags.every(t=>equipment.tags.includes(t)))continue;
  if(s.levelMin!==null&&context.level!==null&&(context.level<s.levelMin||context.level>s.levelMax!)||s.variantId!==null&&context.variantId!==null&&s.variantId!==context.variantId||s.contextId!=='general'&&context.contextId!==null&&s.contextId!==context.contextId||s.referenceId!==null&&context.referenceId!==null&&s.referenceId!==context.referenceId||s.roleId!==null&&context.roleId!=null&&s.roleId!==context.roleId)continue;
  if(s.levelMin!==null&&context.level===null||s.variantId!==null&&context.variantId===null||s.contextId!=='general'&&context.contextId===null||s.referenceId!==null&&context.referenceId===null||s.roleId!==null&&context.roleId==null){uncertain.push(p);continue;}
  relevant.push(p);
 }
 const ids=new Set(relevant.map(x=>x.id)),exceptions=bundle.claims.compatibilityExceptions.filter(x=>ids.has(x.specificClaimId)&&x.generalClaimIds.some(g=>ids.has(g))),suppressed=new Set(exceptions.flatMap(x=>x.generalClaimIds));const effective=relevant.filter(x=>!suppressed.has(x.id));
 const base={evidenceIds:ordered([...relevant,...uncertain].map(x=>x.id)),sourceIds:ordered([...relevant,...uncertain].flatMap(x=>x.claim.sourceIds).concat(exceptions.flatMap(x=>x.sourceIds))),reasons:exceptions.map(x=>'explicit_exception:'+x.id)};
 if(uncertain.length)return {...base,status:'unknown',conflict:false,reasons:[...base.reasons,'configuration_scope_unresolved']};
 if(new Set(effective.map(x=>x.claim.value)).size>1)return {...base,status:'unknown',conflict:true,reasons:[...base.reasons,'unresolved_compatibility_conflict']};
 if(!effective.length)return {...base,status:'unknown',conflict:false,reasons:['no_current_reviewed_compatibility_claim']};
 if(effective[0].claim.value===true&&(equipment.unique||equipment.specialMechanics.length||equipment.restrictions?.length)&&!effective.some(x=>scopes.get(x.claim.scopeId)?.equipmentId===equipment.id))return {...base,status:'unknown',conflict:false,reasons:[...base.reasons,'item_specific_review_required']};
 return {...base,status:effective[0].claim.value===true?'compatible':'incompatible',conflict:false};
}

/** Future evaluators must select reviewed models against explicit as-of/patch, not call unpinned rules. */
export function selectReviewedMechanicalModel(bundle:KnowledgeBundle,registry:CatalogRegistry,scopeId:string,methodologyId:string,asOf:string,gameVersion:string|null,mode:'production'|'synthetic'='production'):ReviewedMechanicalModel|null{
 const usable=new Set(projectClaims(bundle,registry,asOf,gameVersion,mode).filter(x=>x.usable).map(x=>x.id));
 const model=bundle.mechanics.records.find(m=>m.scopeId===scopeId&&m.methodologyId===methodologyId&&m.gameVersion===gameVersion);
 return model&&model.claims.length>0&&model.claims.every(c=>usable.has(c.id))?structuredClone(model):null;
}
/** An anchor's evidence and scenario must all remain current; exact benchmark group only. */
export function selectReviewedBenchmark(bundle:KnowledgeBundle,registry:CatalogRegistry,group:Pick<ReviewedBenchmark,'category'|'roleId'|'levelMin'|'levelMax'|'equipmentSlot'|'scenarioId'|'metric'|'methodologyId'>,asOf:string,gameVersion:string|null,mode:'production'|'synthetic'='production'):ReviewedBenchmark|null{
 const usable=new Set(projectClaims(bundle,registry,asOf,gameVersion,mode).filter(x=>x.usable).map(x=>x.id));
 const b=bundle.benchmarks.records.find(b=>b.gameVersion===gameVersion&&b.category===group.category&&b.roleId===group.roleId&&b.levelMin===group.levelMin&&b.levelMax===group.levelMax&&b.equipmentSlot===group.equipmentSlot&&b.scenarioId===group.scenarioId&&b.metric===group.metric&&b.methodologyId===group.methodologyId);
 return b&&b.evidenceIds.every(x=>usable.has(x))?structuredClone(b):null;
}
