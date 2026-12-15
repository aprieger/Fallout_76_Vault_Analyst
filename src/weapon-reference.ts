/** Narrow static reference comparison; NEVER a reviewed mechanical model or owned-item grade. */
import {assertSafeJson,finite,requireValid,record} from './foundation-validation.js';
import {applyNumericOperation} from './mechanics.js';
import {candidateCycleDps} from './weapon-models.js';
import {unknownGrade} from './scoring.js';
import {resolveConfiguration} from './configuration.js';
import type {Item} from './importer.js';

export interface TenMmEvidence {
 schemaVersion:1;status:'reference-only';productionEligible:false;version:'1.7.28.16';
 sourceSha256:string;weapon:string;quad:string;curve:string;capacity:number;quadBonus:number;
 quadCapacity:number;ammoPerShot:number;projectiles:number;damageCurvePoint:number;
 attackDelaySeconds:number;reloadAnimationSeconds:number;rawAPCost:number;damageBonusMultiplier:number;
 archiveOverrideStatus:'unverified';grade:null;blockers:string[];
}
/** This adapter accepts the fixed, local decoder output, not an import card or published claim. */
export function compareTenMm(e:TenMmEvidence){
 assertSafeJson(e);
 requireValid(record(e)&&e.schemaVersion===1&&e.status==='reference-only'&&e.productionEligible===false&&e.grade===null&&
  e.version==='1.7.28.16'&&e.weapon==='00004822'&&e.quad==='004F6AB1'&&e.curve==='0080F206'&&
  e.sourceSha256==='d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed'&&
  e.archiveOverrideStatus==='unverified'&&Array.isArray(e.blockers)&&e.blockers.length>0&&e.blockers.every(x=>typeof x==='string'&&x.length>0),
  'Invalid research reference scope');
 requireValid(Number.isSafeInteger(e.capacity)&&e.capacity>0&&e.ammoPerShot===1&&e.projectiles===1&&
  e.damageBonusMultiplier===1&&[e.quadBonus,e.damageCurvePoint,e.attackDelaySeconds,e.reloadAnimationSeconds,e.rawAPCost].every(x=>finite(x)&&x>0),
  'Invalid or unsupported numerical reference inputs');
 const capacity=applyNumericOperation(e.capacity,'multiply',1+e.quadBonus);
 requireValid(Number.isSafeInteger(capacity)&&capacity===e.quadCapacity&&capacity>e.capacity,'Capacity calculation mismatch');
 const rate=1/e.attackDelaySeconds;
 const reference=(magazine:number)=>{
  const damage=e.damageCurvePoint;
  return {capacity:magazine,assumedAttacksPerSecond:rate,assumedDamagePerAttack:damage,
   assumedAPCostPerAttack:e.rawAPCost,nominalDamagePerAP:damage/e.rawAPCost,
   nominalDamagePerMagazine:damage*magazine,nominalAPPerMagazine:e.rawAPCost*magazine,
   nominalFiringSeconds:magazine/rate,nominalCycleSeconds:magazine/rate+e.reloadAnimationSeconds,
   candidateCycleDamagePerSecond:candidateCycleDps({kind:'magazine',damagePerAttack:damage,
    attacksPerSecond:rate,magazine,reloadSeconds:e.reloadAnimationSeconds,startupSeconds:0})};
 };
 const standard=reference(e.capacity),quad=reference(capacity);
 assertSafeJson([standard,quad]);
 return {schemaVersion:1,status:'reference-only' as const,productionEligible:false as const,gameVersion:e.version,
  standard,quad,capacityIncrease:capacity-e.capacity,capacityIncreasePct:(capacity/e.capacity-1)*100,
  candidateCycleIncreasePct:(quad.candidateCycleDamagePerSecond/standard.candidateCycleDamagePerSecond-1)*100,
  reloadsFor48ShotsFromFull:{standard:Math.floor(47/e.capacity),quad:Math.floor(47/capacity)},
  assumptions:['Isolated standard template and first-star Quad; no secondary legendary effects or character modifiers.',
   'Startup curve value treated as nominal unmitigated attack damage; actual damage composition and archive overrides unverified.',
   'Attack delay is treated as interattack interval; raw reload animation is treated as reload duration; no startup, target resistance, misses, criticals, AP cap or reload buffs.',
   'Linked ammo-health perk is not applied to capacity a second time. No runtime equivalence is asserted.',
   'Shared magazine-cycle convention uses N/r, not (N-1)/r. This is a candidate physical model, not measured DPS.'],
  assessment:unknownGrade('reference:10mm-standard-quad','reference:static-7.3.4','No reviewed theoretical criterion plan, complete benchmark or publication approval'),
  blockers:e.blockers};
}

/** Compare only displayed observations; neither record is asserted to have standard mods. */
export function crossCheckTenMm(items:readonly Item[],e:TenMmEvidence){
 const rows=items.filter(i=>i.category==='weapon').map(i=>({i,c:resolveConfiguration(i)}))
  .filter(({c})=>c.equipmentId==='weapon:10mm-pistol'&&c.level===45);
 const observations=rows.map(({i,c})=>{
  const single=(key:string)=>{const v=c.stats.filter(s=>s.key===key).map(s=>s.value);
   return v.length&&v[0]!==null&&v.every(n=>n===v[0])?v[0]:null;};
  const isQuad=c.effects.some(x=>x.slot===1&&x.effectId==='effect:w:1:quad');
  return {group:isQuad?'quad':'non-quad',
   capacity:single('display_capacity'),damage:single('damage'),ap:single('ap_cost'),
   // raw display field; rate conversion is externally corroborated, not assumed in the importer.
   rate: i.stats.weaponDisplayRateOfFire??null};
 });
 const groups=['non-quad','quad'].map(group=>{
  const members=observations.filter(o=>o.group===group);
  const range=(key:'capacity'|'damage'|'ap'|'rate')=>{
   const v=members.map(o=>o[key]).filter((n):n is number=>finite(n));
   return {count:v.length,min:v.length?Math.min(...v):null,max:v.length?Math.max(...v):null};
  };
  return {group,records:members.length,capacity:range('capacity'),damage:range('damage'),ap:range('ap'),rate:range('rate')};
 });
 return {referenceOnly:true,records:rows.length,groups,
  capacityMatches:observations.filter(o=>o.capacity===(o.group==='quad'?e.quadCapacity:e.capacity)).length,
  apMatches:observations.filter(o=>o.ap===e.rawAPCost).length,
  rateMatches:observations.filter(o=>finite(o.rate)&&Math.abs(o.rate/10-1/e.attackDelaySeconds)<1e-5).length,
  damageCurveMatches:observations.filter(o=>o.damage===e.damageCurvePoint).length,
  controlledPair:false,importGameVersion:null,
  notes:['Non-Quad is not necessarily nonlegendary or otherwise identical. Unknown installed mods, character context and import patch remain blockers.',
   'No grade, score, compatibility publication or recommendation is inferred from displayed observations.']};
}

/** Sensitivity of the same candidate model to common displayed damage; not a base-stat correction. */
export function observedDamageSensitivity(e:TenMmEvidence, check:ReturnType<typeof crossCheckTenMm>){
 const baseline=compareTenMm(e);
 const [standard,quad]=check.groups;
 const d=standard?.damage.min;
 if(check.records!==2||standard?.records!==1||quad?.records!==1||!finite(d)||d<=0||
  standard.damage.max!==d||quad.damage.min!==d||quad.damage.max!==d||
  check.capacityMatches!==2||check.apMatches!==2||check.rateMatches!==2)return null;
 const rate=1/e.attackDelaySeconds;
 const cycle=(magazine:number)=>candidateCycleDps({kind:'magazine',damagePerAttack:d,
  attacksPerSecond:rate,magazine,reloadSeconds:e.reloadAnimationSeconds,startupSeconds:0});
 const a=cycle(e.capacity),b=cycle(e.quadCapacity);
 return {status:'reference-only' as const,productionEligible:false as const,grade:null,
  observedDamage:d,curveDamage:e.damageCurvePoint,observedToCurveRatio:d/e.damageCurvePoint,
  differencePct:(d/e.damageCurvePoint-1)*100,standardCycle:a,quadCycle:b,
  candidateIncreasePct:(b/a-1)*100,curveCandidateIncreasePct:baseline.candidateCycleIncreasePct,
  cause:null,controlledPair:false,
  assumptions:['Displayed damage is used only as an alternative numerical input, never a clean base.',
   'Same unvalidated timing convention as the static reference; secondary effects are not modeled.',
   'Relative gain is invariant to a shared positive damage scalar; this does not establish runtime DPS.']};
}

// Snapshot-derived theoretical reference candidates; deliberately not calibrated role
// grades. This scope permits comparing native metrics without player input/timing.
export interface PistolReferenceEvidence {
 status:'reference-only'|'blocked';equipmentId:string;weapon:string;editorId:string;level?:number;
 eligibleLevels?:number[];damageCurvePoint?:number;capacity?:number;ammoPerShot?:number;projectiles?:number;
 nativeAPCost?:number;apModifier?:number;nativeSpeed?:number;nativeReloadSpeed?:number;
 nativeAttackDelaySeconds?:number;nativeReloadAnimationSeconds?:number;timingModel?:'magazine'|null;
 boltActionFlag?:boolean;sequentialReloadKeyword?:boolean;
 quadAttachEvidence?:{weaponTargetKeyword:string;attachPoint:string;matches:boolean;effectRecord:string;capacityBonus:number};
 recordHashes?:Record<string,string>;curve?:string;curveSha256?:string;defaultMods?:string[];checkedModIds?:string[];
 productionEligible:false;grade:null;reason?:string;
}
const pistolScope:Record<string,string>={'weapon:10mm-pistol':'00004822','weapon:pipe-pistol':'00024F55','weapon:44-pistol':'000CE97D',
 'weapon:western-revolver':'00113D6A','weapon:pipe-revolver':'0014831B','weapon:single-action-revolver':'001C7A69'};
/** Candidate endpoints from the complete declared comparison group, not hand-picked
 * numeric constants. A failed/missing reference invalidates the whole anchor group.
 * These are reference candidates for review, not published Benchmark objects. */
export function comparePistolReferences(e:TenMmEvidence & {pistolReferences:PistolReferenceEvidence[]}){
 const ten=compareTenMm(e);assertSafeJson(e.pistolReferences);
 requireValid(Array.isArray(e.pistolReferences)&&e.pistolReferences.length===Object.keys(pistolScope).length&&
  new Set(e.pistolReferences.map(x=>x.equipmentId)).size===Object.keys(pistolScope).length&&
  e.pistolReferences.every(x=>record(x)&&Object.hasOwn(pistolScope,x.equipmentId)&&pistolScope[x.equipmentId]===x.weapon&&x.productionEligible===false&&x.grade===null),
  'Invalid theoretical reference cohort');
 const references=e.pistolReferences.map(x=>{
  if(x.status==='blocked'){
   requireValid(typeof x.reason==='string'&&x.reason.length>0,'Blocked reference lacks explanation');
   return {equipmentId:x.equipmentId,weapon:x.weapon,status:'blocked' as const,reason:x.reason,standard:null,quad:null,grade:null};
  }
  const {level,eligibleLevels,damageCurvePoint:d,capacity:m,nativeAPCost:ap,apModifier:mod,quadAttachEvidence:q}=x;
  requireValid(x.status==='reference-only'&&Number.isSafeInteger(level)&&Array.isArray(eligibleLevels)&&eligibleLevels.length>0&&eligibleLevels.every((v,i)=>Number.isSafeInteger(v)&&v>0&&(i===0||v>eligibleLevels[i-1]))&&level===eligibleLevels.at(-1)&&
   finite(d)&&d>0&&Number.isSafeInteger(m)&&Number(m)>0&&x.ammoPerShot===1&&x.projectiles===1&&finite(ap)&&ap>0&&finite(mod)&&mod>-1&&
   q&&typeof q.matches==='boolean'&&q.effectRecord===e.quad&&q.capacityBonus===e.quadBonus&&q.weaponTargetKeyword==='005FF5F5'&&q.attachPoint==='001E32C8'&&
   record(x.recordHashes)&&[x.weapon,x.curve,...(x.checkedModIds??[])].every(id=>typeof id==='string'&&/^[0-9A-F]{8}$/.test(id)&&/^[a-f0-9]{64}$/.test(x.recordHashes![id]??''))&&
   typeof x.curveSha256==='string'&&/^[a-f0-9]{64}$/.test(x.curveSha256)&&Array.isArray(x.defaultMods)&&x.defaultMods.length>0&&Array.isArray(x.checkedModIds)&&x.defaultMods.every(id=>x.checkedModIds!.includes(id)),
   'Invalid theoretical pistol inputs');
  const damage=d!,magazine=m!,apCost=applyNumericOperation(ap!,'multiply',1+mod!);
  const newCapacity=q!.matches?applyNumericOperation(magazine,'multiply',1+q!.capacityBonus):null;
  requireValid(newCapacity===null||Number.isSafeInteger(newCapacity)&&newCapacity>magazine,'Invalid Quad candidate capacity');
  const timing=x.timingModel==='magazine';
  requireValid(x.timingModel===null||timing&&x.weapon===e.weapon&&x.nativeSpeed===1&&x.nativeReloadSpeed===1&&x.boltActionFlag===false&&x.sequentialReloadKeyword===false&&
   x.nativeAttackDelaySeconds===e.attackDelaySeconds&&x.nativeReloadAnimationSeconds===e.reloadAnimationSeconds&&damage===e.damageCurvePoint&&magazine===e.capacity&&apCost===e.rawAPCost&&newCapacity===e.quadCapacity,
   'Unsupported magazine timing scope');
  if(x.weapon===e.weapon)requireValid(timing,'Primary reference must retain its exact timing model');
  const stats=(capacity:number)=>({capacity,nominalDamagePerAttack:damage,nominalDamagePerMagazine:damage*capacity,
   unroundedAPCostPerAttack:apCost,nominalDamagePerAP:damage/apCost,
   theoreticalCycleDamagePerSecond:timing?candidateCycleDps({kind:'magazine',damagePerAttack:damage,attacksPerSecond:1/e.attackDelaySeconds,magazine:capacity,reloadSeconds:e.reloadAnimationSeconds,startupSeconds:0}):null});
  return {equipmentId:x.equipmentId,weapon:x.weapon,level,status:'reference-only' as const,
   standard:stats(magazine),quad:newCapacity===null?null:stats(newCapacity),quadStaticAttachmentMatch:q!.matches,
   timingBlocker:timing?null:'No reviewed timing interpretation for this native animation/bolt/reload type; no DPS inferred',grade:null};
 });
 const complete=references.every(r=>r.standard!==null);
 const usable=references.flatMap(r=>r.standard&&r.status==='reference-only'?[{equipmentId:r.equipmentId,level:r.level!,...r.standard}]:[]);
 const anchors=(['nominalDamagePerAttack','capacity','nominalDamagePerMagazine','nominalDamagePerAP'] as const).flatMap(metric=>{
  if(!complete)return [];
  const ordered=[...usable].sort((a,b)=>a[metric]-b[metric]||a.equipmentId.localeCompare(b.equipmentId));
  const lower=ordered[0],upper=ordered.at(-1)!;
  if(lower[metric]===upper[metric])return [];
  return [{metric,status:'candidate-unreviewed',lower:{equipmentId:lower.equipmentId,level:lower.level,value:lower[metric]},
   upper:{equipmentId:upper.equipmentId,level:upper.level,value:upper[metric]},referenceCount:ordered.length,
   lowerTies:ordered.filter(r=>r[metric]===lower[metric]).map(r=>r.equipmentId),upperTies:ordered.filter(r=>r[metric]===upper[metric]).map(r=>r.equipmentId)}];
 });
 const result={methodologyId:'esm-first-pistol-reference-7.3.6',status:'reference-only' as const,productionEligible:false as const,
  scope:'Six explicitly selected ordinary ballistic pistol default templates at highest native eligible level; not exhaustive role or owned configuration coverage',
  snapshotVersion:e.version,sourceSha256:e.sourceSha256,referenceCount:references.length,calculatedReferences:usable.length,
  quadCandidates:references.filter(r=>r.quad!==null).length,references,candidateAnchors:anchors,
  assessment:unknownGrade('reference:pistol-defaults','esm-first-pistol-reference-7.3.6','Role criteria, reference legality and calibrated benchmark approval outstanding'),
  assumptions:['Exact EILV maximum and exact CVT0 point, no interpolation; curve damage is nominal unmitigated single projectile damage.',
   'Default OMOD chain checked for damage/capacity-changing properties; other properties are outside these limited metrics.',
   'A single direct AP MUL+ADD modifier with zero additive term is modeled as base × (1 + parameter); rounding and runtime AP cost remain unverified.',
   'Quad static target and attachment match is necessary, not sufficient, for complete legality. Linked ammo-health perk is not added twice.',
   'Only the 10mm magazine-cycle convention is modeled. Gameplay cadence is optional corroboration, not an input or mandatory gate.',
   'Observed endpoint references are review candidates, not calibrated grade thresholds; no score or grade is inferred.']};
 assertSafeJson(result);return result;
}
