/** Direct-channel candidate evaluator. No production grading, no physical weapon use. */
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {createHash} from 'node:crypto';
import {candidateCycleDps} from './dist/weapon-models.js';
import {curveSensitivity,contexts,limbScopeAllows,cripplingInactiveReason} from './dist/weapon-ballistic.js';
import {percentFactor} from './dist/weapon-expanded.js';
import {resolveConfiguration} from './dist/configuration.js';
const fixtureBytes=readFileSync(new URL('./evidence/phase7-tasks/specialized-native.json',import.meta.url));
if(createHash('sha256').update(fixtureBytes.toString('utf8').trim()).digest('hex')!=='b1bbb8698d87111a8e30f8aad064818cc501418f6a27f15a2a06c6cbcbe09643')throw Error('Tampered specialized evidence fixture');
const fixture=JSON.parse(fixtureBytes.toString('utf8'));
export const validateSpecialized=e=>{if(!isDeepStrictEqual(e,fixture))throw Error('Specialized native evidence differs from pinned checkpoint');};
const hypotheses=['additive-percent','compound-percent'];
const curves={bloodied:'healthFraction',juggernauts:'healthPoints',aristocrats:'caps',junkies:'addictions',polished:'conditionRatio',mutants:'mutations',gourmands:'gourmandActorValue'};
const inactive={vital:'no critical attacks',lucky:'no VATS charge',inertial:'no kills/AP constraints',intelligence:'no SPECIAL-derived buffs',charisma:'no SPECIAL-derived buffs',luck:'no SPECIAL-derived buffs',agility:'no SPECIAL-derived buffs',perception:'no SPECIAL-derived buffs',bashers:'no bash',ghosts:'no stealth or defensive constraints',stalkers:'no accuracy/stealth constraints',nimble:'stationary', 'anti-armor':'zero target resistance', 'v-a-t-s-enhanced':'no VATS', 'v-a-t-s-optimized':'no AP-limited attacks',lightweight:'no encumbrance constraint',steadfast:'no incoming damage',resilient:'no incoming damage',durability:'fixed condition without degradation',vampires:'healing excluded',hitmans:'hip-fire only'};
const supported=new Set([...Object.keys(curves),...Object.keys(inactive),'quad','rapid','swift','executioners','instigating','last-shot','two-shot','furious']);
const name=id=>id.split(':').at(-1);
const guard=(ok,msg)=>{if(!ok)throw Error(msg);};
const pos=n=>Number.isFinite(n)&&n>0;
export const scenarios=contexts.map((c,i)=>({...c,mutations:i?5:0,gourmandActorValue:i?8:0,coreChargeFraction:i?.5:1,spinUpSeconds:i?1:0}));
// Fixed hypothetical target HP, actor-value inputs and charge; not inferred inventory state.
function bonus(e,n,c){
 if(n in curves){const v=curveSensitivity(e.effects[n].curves[0].points,c[curves[n]]);return v===null?null:v/100;}
 if(n==='executioners')return c.targetHealth<=e.locked.executioners.threshold.value?e.locked.executioners.bonus:0;
 if(n==='instigating'){const p=e.effects.instigating.perks[0].entries[0];guard(p.entryPoint===167&&p.function===2&&p.conditions.length===1&&p.conditions[0].function===430&&p.conditions[0].type===96,'Unresolved Instigating predicate');return c.targetHealth>=p.conditions[0].comparison?p.floatParameter:0;}
 if(n==='two-shot')return .75;
 if(n==='furious')return c.onslaughtStacks*.05;
 return 0;
}
/** Shared theoretical effect inputs for the informational single-projectile ranged MVP.
 * General/ranged native target and star match are provisional applicability, not approval.
 * Unknown, melee-only, explosive and unmodeled interactions are never neutralized. */
export function previewDirectLegendary(e,roll,c){
 const bonuses={},inactiveReasons={},known=[];let explosiveRatio=0;
 for(const id of roll){const n=name(id),f=e.effects[n],slot=Number(id.split(':')[2]);
  if(!f||f.effectId!==id||f.slot!==slot||f.blockers.length||!(supported.has(n)||['explosive','hunters','glowing'].includes(n))||!['ma_legendarycrafting_weapon','ma_legendarycrafting_weaponranged'].includes(f.targetEditorId)||f.attach!==['','001E32C8','004E89A8','004E89A9','004E89AA'][slot])continue;
  if(n==='explosive'){const op=f.operations.filter(o=>o.property===94&&o.function===2&&o.linkedFormId==='007A6C35');if(op.length!==1||op[0].actorValueParameter!==20)continue;explosiveRatio=op[0].actorValueParameter/100;}
  const b=bonus(e,n,c);if(b===null||!Number.isFinite(b)||b<0)continue;
  known.push(id);bonuses[n]=b;
  if(n in inactive)inactiveReasons[n]=inactive[n];
  else if(n==='hunters')inactiveReasons[n]='fixed non-animal target';
  else if(n==='glowing')inactiveReasons[n]='no kills or radiation feedback';
  else if(n==='executioners'&&c.targetHealth>e.locked.executioners.threshold.value)inactiveReasons[n]='target above executioner threshold';
  else if(n==='instigating'&&b===0)inactiveReasons[n]='target below native Instigating threshold';
 }
 return {known,bonuses,inactiveReasons,allowManualRapid:known.includes('effect:w:2:rapid'),targetHealth:c.targetHealth,explosiveRatio};
}
function choices(r){
 // Full Cartesian search over unique supported mechanical signatures in each fixed
 // factory slot. Equivalent roots remain recorded in native evidence. No cross-slot
 // child changes or arbitrary missing operations. Each candidate lists its actual roots.
 const arrays=Object.entries(r.choices).map(([s,cs])=>{
  const d=cs.find(c=>c.root===r.defaults[s]);if(!d||d.blocker)return [];
  const seen=new Map();for(const c of [d,...cs]){if(c.blocker)continue;const k=JSON.stringify(c.operations.map(o=>[o.property,o.function,o.type,o.value,o.property===77||o.property===65?o.value1Raw:null]));if(!seen.has(k))seen.set(k,c);}
  return [...seen.values()];
 });
 let all=[[]];for(const a of arrays){guard(all.length*a.length<=10000,'Configuration candidate limit');all=all.flatMap(x=>a.map(v=>[...x,v]));}return all;
}
function projection(r,mods,names,c,h,e,preview){
 const n=r.native.raw,ops=mods.flatMap(x=>x.operations),by=k=>ops.filter(o=>o.property===k),vs=k=>by(k).map(o=>o.value),has=x=>names.includes(x);
 if(new Set(ops.map(o=>`${o.record}:${o.offset}`)).size!==ops.length||[0,4,25,28,106].some(k=>by(k).length>1))return null;
 if(n.ammoUnitsPerAttack!==1||!pos(n.reloadAnimationSeconds)||!pos(n.reloadSpeed)||r.native.trace.blockers.length||r.factoryBlockers.length)return null;
 // Charged/continuous special attack models require their own timing and payloads.
 if(r.equipmentId==='weapon:gauss-rifle')return null; // DAMS retained separately, nominal direct-channel fixed-condition scenario only
 const auto=by(25).length?by(25)[0].value===1:Boolean(n.flags&32768);
 let speed=n.speed,delay=n.attackDelaySeconds,rate,timing;const so=by(0)[0],d=by(4)[0];
 if(so){if(so.function===0)speed=so.value;else if(so.function===2)speed+=so.value;else if(so.function===1)speed*=1+so.value;else return null;}
 if(d){if(d.function===0)delay=d.value;else if(d.function===1)delay*=1+d.value;else return null;}
 // Tesla automatic has a native SET delay, distinct from the historical speed model.
 // Use the delay-based branch as an explicit sensitivity; other auto weapons reuse
 // the existing historical factor, not a current-patch animation measurement.
 if(auto&&d?.function===0){rate=1/delay;timing='automatic-set-delay-sensitivity';if(has('rapid')){if(!preview?.allowManualRapid)return null;rate*=1.25;timing+='-rapid-rate-hypothesis';}}
 else if(auto){if(d)return null;rate=9.1*speed*(has('rapid')?1.25:1);timing='historical-auto-speed-sensitivity';}
 else {if((has('rapid')&&!preview?.allowManualRapid)||so)return null;rate=1/delay*(has('rapid')?1.25:1);timing=has('rapid')?'native-delay-rapid-rate-hypothesis':'native-delay-sensitivity';}
 if(!pos(rate))return null;
 // Core ammo: distinct fields for capacity versus charge. Quad and ammo-health
 // perk duplicates are alternative representations, NEVER multiplied twice.
 let capMods=vs(12);const core=r.kind==='core';
 if(core){const ammoLinks=by(65).filter(o=>o.value===0x7b23c8);if(ammoLinks.length>1||ammoLinks.length!==capMods.length||capMods.some(x=>x!==.5))return null;
  if(ammoLinks.length){const p=e.links['007B23C8'].perks[0].entries[0];guard(p.entryPoint===125&&p.floatParameter===.5,'Unresolved core health modifier');}
  if(has('quad')){const p=e.links['0072F407'].perks[0].entries[0];guard(p.entryPoint===125&&p.floatParameter===3,'Unresolved Quad core health');}
 }
 if(has('quad'))capMods=[...capMods,3];
 const capacityUnits=n.capacityUnits*percentFactor(capMods,h);const fraction=core?c.coreChargeFraction:1;
 // Explicit integer rounding sensitivity: floor for noninteger ordinary magazines;
 // core partial charge floors shots, no inference of actual core charge.
 const units=core?Math.floor(capacityUnits*fraction+1e-9):Number.isSafeInteger(capacityUnits)?capacityUnits:Math.floor(capacityUnits+1e-9); // floor is explicit sensitivity, not runtime rounding certification
 if(!Number.isSafeInteger(units)||units<=0)return null;
 const reload=n.reloadAnimationSeconds/(n.reloadSpeed*percentFactor([...vs(76),...(has('swift')?[Math.fround(.15)]:[])],h));
 const bs=names.map(x=>preview&&Object.hasOwn(preview.bonuses,x)?preview.bonuses[x]:bonus(e,x,c));if(bs.some(x=>x===null))return null;
 const factor=1+vs(106).reduce((a,b)=>a+b,0)+bs.reduce((a,b)=>a+b,0);if(!pos(factor))return null;
 const nativeChannels=r.kind==='explosion'?[{channel:'EXPL',damageTypeId:null,...r.payload.explosionCurve}]:r.native.channels;
 if(r.kind==='explosion'&&(vs(28).length||vs(77).length))return null;
 // No multiplying an aggregate curve by projectile count. Typed OMOD applies
 // only to the exact DAMA type, never also to CVT0. Unmatched types are retained.
 const channels=nativeChannels.map(ch=>{const modifiers=ch.channel==='DAMA'?by(77).filter(o=>o.value1Raw===parseInt(ch.damageTypeId,16)).map(o=>o.value):ch.channel==='CVT0'?vs(28):[];const base=ch.point*percentFactor(modifiers,h);const direct=base*factor;const damage=direct+(has('explosive')&&preview?.explosiveRatio?(h==='additive-percent'?base:direct)*preview.explosiveRatio:0);const last=has('last-shot')?.25*(h==='additive-percent'?base:damage):0;return {channel:ch.channel,damageTypeId:ch.damageTypeId,curveId:ch.curveId,nativePoint:ch.point,baseDamage:base,damagePerAttack:damage,lastShotExpectedBonus:last,expectedDamagePerMagazine:damage*units+last};});
 if(!channels.length)return null;
 const damage=channels.reduce((a,b)=>a+b.damagePerAttack,0),last=channels.reduce((a,b)=>a+b.lastShotExpectedBonus,0),startup=r.spinUp?c.spinUpSeconds:0;
 const dps=candidateCycleDps({kind:r.spinUp?'heavy-magazine':'magazine',damagePerAttack:damage+last/units,attacksPerSecond:rate,magazine:units,reloadSeconds:reload,startupSeconds:startup});
 return {configuration:Object.fromEntries(mods.map(m=>[m.slot,m.root])),factory:mods.every(m=>r.defaults[m.slot]===m.root),hypothesis:h,automatic:auto,timing,capacityUnits,capacity:units,capacityRounding:units===capacityUnits?'exact':core?'floor-after-charge':'floor-ordinary-hypothesis',coreChargeFraction:core?fraction:null,coreCapacityInterpretation:core?'one matched capacity/health modifier per effect; not both':null,attacksPerSecond:rate,reloadSeconds:reload,startupSeconds:startup,channels,damagePerAttack:damage,projectilesPerAttack:n.projectiles+(has('two-shot')?1:0),projectileDistribution:n.projectiles>1?(preview&&has('two-shot')?'aggregate curve once; Two Shot bonus once; pellet share not asserted':'aggregate curve once; equal pellet share not asserted'):has('two-shot')?'aggregate bonus only; split unresolved':null,lastShotExpectedBonus:last,expectedDamagePerMagazine:damage*units+last,sustainedDps:dps,grade:null,productionEligible:false};
}
export function evaluateSpecializedRoll(r,roll,c,e,scope,preview){
 guard(roll.length<=4&&new Set(roll.map(x=>x.split(':')[2])).size===roll.length&&Object.values(c).every(Number.isFinite)&&c.healthFraction>=0&&c.healthFraction<=1&&c.targetHealth>=0&&c.targetHealth<=1&&c.coreChargeFraction>0&&c.coreChargeFraction<=1&&c.spinUpSeconds>=0&&c.onslaughtStacks>=0&&c.onslaughtStacks<=9,'Invalid roll or scenario');
 const names=roll.map(name);if(roll.some((x,i)=>!r.effects.includes(x)||(!supported.has(names[i])&&!preview?.known.includes(x)&&!(names[i]==='crippling'&&limbScopeAllows(scope,r.equipmentId,roll)))))return null;
 // Explosion and multi-pellet Two Shot interaction is not aggregate single projectile.
 if(names.includes('two-shot')&&(r.kind==='explosion'||r.kind==='shotgun')&&!preview)return null;
 if(names.includes('explosive')&&(!preview?.explosiveRatio||r.kind==='explosion'))return null;
 const configs=choices(r);const alternatives=hypotheses.map(h=>{const candidates=configs.map(m=>projection(r,m,names,c,h,e,preview)).filter(Boolean).sort((a,b)=>b.sustainedDps-a.sustainedDps||JSON.stringify(a.configuration).localeCompare(JSON.stringify(b.configuration)));return {hypothesis:h,factory:candidates.find(x=>x.factory)??null,best:candidates[0]??null,candidates};});
 return {roll,scenario:c,inactiveEffects:names.filter(n=>n in inactive||n==='crippling'||preview&&Object.hasOwn(preview.inactiveReasons,n)).map(n=>({effectId:e.effects[n].effectId,reason:n==='crippling'?cripplingInactiveReason:preview?.inactiveReasons[n]??inactive[n]})),alternatives,globalOptimum:null,grade:null,productionEligible:false};
}
export function evaluateSpecialized(e,items=null,mode='general',scope){
 validateSpecialized(e);
 const references=e.references.map(r=>({equipmentId:r.equipmentId,level:r.level,ownedRecords:r.ownedRecords,native:r,result:evaluateSpecializedRoll(r,[],scenarios[0],e),chargeStartupSensitivity:r.spinUp?(r.kind==='core'?[1,.5]:[1]).flatMap(coreChargeFraction=>[0,1].map(spinUpSeconds=>evaluateSpecializedRoll(r,[],{...scenarios[0],coreChargeFraction,spinUpSeconds},e))):null}));
 const grouped=new Map();for(const item of items??[]){if(item.category!=='weapon')continue;const c=resolveConfiguration(item),effects=c.effects.map(x=>x.effectId);const valid=item.stars!==null&&item.effects.length===effects.length&&item.stars===effects.length&&effects.every((id,i)=>id!==null&&c.effects[i].slot===i+1&&id.startsWith(`effect:w:${i+1}:`))&&!c.unresolved.some(x=>x==='invalid_or_duplicate_effect'||x==='star_count'||x.startsWith('effect_slot_'));const k=JSON.stringify([c.equipmentId,c.level,effects,valid]);const old=grouped.get(k);if(old){old.count++;continue;}const r=e.references.find(x=>x.equipmentId===c.equipmentId&&x.level===c.level);const results=r&&valid?scenarios.map(ctx=>evaluateSpecializedRoll(r,effects,ctx,e,scope)):[];const ok=results.some(x=>x?.alternatives.some(a=>a.candidates.length));grouped.set(k,{equipmentId:c.equipmentId,level:c.level,effects,count:1,scenarios:results,reason:ok?null:!valid?'unresolved_roll':!r?'outside_exact_reference_scope':'unsupported_roll_or_timing_or_factory'});}
 const groups=[...grouped.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,v])=>v),total=groups.reduce((n,g)=>n+g.count,0),scoped=groups.filter(g=>g.reason===null).reduce((n,g)=>n+g.count,0);
 const counterfactuals=groups.filter(g=>g.reason===null).flatMap(g=>{const r=e.references.find(x=>x.equipmentId===g.equipmentId&&x.level===g.level);return g.scenarios.flatMap(s=>s?s.roll.map(id=>{const cf=evaluateSpecializedRoll(r,s.roll.filter(x=>x!==id),s.scenario,e,scope);return {equipmentId:g.equipmentId,roll:s.roll,scenario:s.scenario,removedEffect:id,comparisons:s.alternatives.map((a,i)=>{const withDps=a.best?.sustainedDps??null,withoutDps=cf?.alternatives[i].best?.sustainedDps??null;return {hypothesis:a.hypothesis,withDps,withoutDps,delta:withDps===null||withoutDps===null?null:withDps-withoutDps,legalMarginal:null};})};}):[]);});
 return {schemaVersion:1,status:'specialized-channel-sensitivity-only',productionEligible:false,grade:null,snapshotVersion:e.version,sourceSha256:e.sourceSha256,archiveSha256:e.archiveSha256,assumptions:['Native direct channels, zero resistance, all ideal hits, single target, no chains, no criticals, no VATS, no ADS, no incoming damage, no sneak, no falloff, no condition degradation, no kills or player buffs. Shotgun CVT0 assumed aggregate, never multiplied by pellets. No pellet allocation or resistance formula. Flamer burn enchantment excluded, launcher impact and radius/falloff excluded. Explosion curve alone is scaled by conditional damage bonuses as a sensitivity, not proven runtime explosion scaling.','Core native capacity units interpreted as shots at full charge, fractional charge floors shots. Noninteger ordinary capacity uses a separately labeled floor hypothesis. DAMS condition scaling evidence is retained but not applied to outgoing nominal damage; actual durability/condition wear is not calculated. Direct capacity and matching perk 125 are alternate representations, never doubled; actual core health and Power User excluded. Spin-up is explicit 0 or 1 second per reload cycle as hypothetical, not native timing. Historical auto 9.1*speed or exact SET delay hypothesis.','Additive and compound percent alternatives; typed damage adjustment only on matching DAMA channel; property 28 only on CVT0. No DNAM fallback added to exact curve. Fixed hypothetical non-ghoul actor values, including gourmand raw AV (not hunger/thirst inferred), mutations, condition and fixed Onslaught. Two Shot aggregate only for single-projectile nonlauncher; explosive legendary, Crippling, and unknown interactions abstain.' + (scope ? ' Exception: traced no-Medic direct-health scope for Crippling only.' : ''),'Candidate root target/slot and identical child layout only; no crafting legality. Deduplicate equivalent mechanical signatures within slot, factory root preferred. Changed child layouts, unknown factory rank, charge models, zero raw reload duration and special ammo consumption abstain. No reviewed global optimum or benchmark.'],references,counterfactuals,effectEvidence:e.effects,linkedEvidence:e.links,cohort:items===null?null:{mode,weaponRows:total,rowsWithScopedChannelCandidates:scoped,unsupportedRows:total-scoped,definitiveOptimizedPotentialGrades:0,definitiveInstalledGrades:0,productionEligible:false,groups}};
}
