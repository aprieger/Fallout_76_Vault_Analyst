/** Informational, inventory-independent weapon roll grades. Never imported by the
 * recommendation, checklist, reviewed scoring, or release engines. */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolveConfiguration} from './dist/configuration.js';
import {catalog,legendary} from './dist/catalog.js';
import {gradeFor} from './dist/scoring.js';
import {evaluatePistolPreview} from './dist/weapon-expanded.js';
import {validateBallistic,evaluateBallisticRoll,contexts} from './dist/weapon-ballistic.js';
import {validateSpecialized,evaluateSpecializedRoll,scenarios,previewDirectLegendary} from './weapon-specialized-engine.mjs';
import {optimizeNative} from './native-optimizer-engine.mjs';

const pins={
 'evidence/phase7-tasks/expanded-native.json':'56cda4d48cb51c0851319064f85a52ba39700639cf7de5dad78c490367c22c3f',
 'evidence/phase7-tasks/ballistic-native.json':'7898fa7f7466d0fb001c1b4a41053b41121e403fa82507829539a637fb7a79c6',
 'evidence/phase7-tasks/specialized-native.json':'b1bbb8698d87111a8e30f8aad064818cc501418f6a27f15a2a06c6cbcbe09643',
 'evidence/phase7-tasks/crippling-native.json':'972f00c4ebe5ee528eddb582b9676d7ac9838d418bcba05d24f928e5a31d2b91',
 'evidence/phase7-tasks/10mm-acquired-native.json':'0d381e2d937f428ed7e3cc358135fca2775e90869f251fea78d04e2fb5125501',
 'test-fixtures/native-optimizer-10mm.json':'5153379e15df868670569d9497a9345096f14230b06a6dca39e82294c25b0440',
 'test-fixtures/native-optimizer-handmade.json':'e927c5998e772096c29b27e40a6c1f144fdd721fe9e12beafdad3b3fe2f0ba16',
 'evidence/mvp-ranged.json':'77c487fb8e7dcd383ce16168ce0bb2529dcb4155008ee021f8aaad839f3e1b48'
};
function loadPinned(path){const text=readFileSync(new URL(path,import.meta.url),'utf8').trim();if(createHash('sha256').update(text).digest('hex')!==pins[path])throw Error('Weapon preview evidence integrity check failed');return JSON.parse(text);}
export const methodology=Object.freeze({id:'mvp-theoretical-roll-dps-v2',gameVersion:'1.7.28.16',metric:'sustained DPS (modeled channels only)',weight:100,description:'Estimated roll quality relative to the best modeled nonlegendary candidate of the same weapon, level, scenario and mechanical hypothesis. Not an absolute weapon tier or a certified grade.',baselineScore:60,upperRatio:100/60,thresholds:{D:0,C:40,B:60,A:75,S:90},assumptions:['Ideal hits, fixed target health, zero resistance, no critical hits, no VATS, no player damage perks, no falloff; fixed non-animal target, no kills or radiation feedback.','Full magazine cycle: N/r + reload + startup. Additive and compound hypotheses retained.','Only modeled ordinary-mod candidates; native target/recipe evidence does not prove every combination obtainable. The best baseline may include candidates that cannot be modeled for the selected roll; a grade is relative to the best known baseline, not a proven equal-population optimum.','Damage channels not modeled (e.g. launcher impact, flamer burn, Tesla chaining) are not counted or asserted zero. Compare roll grades within the same weapon and scenario; raw DPS across unlike model scopes is not a validated ranking.','For direct single-projectile ranged previews, pinned general/ranged legendary operands are reused under a static applicability assumption. Rapid uses ×1.25 attack rate including manual/bolt as a hypothesis; Two Shot uses one +75% aggregate bonus, not damage per pellet or payload; for shotgun/launcher previews this is a scope-limited hypothesis, not confirmed projectile distribution. Explosive uses the native 20% operand as single-target extra damage, applied to base or adjusted direct damage under alternate hypotheses; native explosion weapons remain unsupported for Explosive. Rank-only integer additions are omitted from exact-level nominal damage in the new ranged references; availability and rank interactions remain unverified. Named identities are not replaced with family values.','Pinned historical game snapshot, not live patch verification. Estimated grades never drive disposal.']});
export const previewScenarios=[{id:'standard',name:'Full health / fresh target',description:'Player 100% / 300 HP, target 100%, 29,000 caps, 0 addictions/mutations/Onslaught, condition 100%, full core, zero spin-up; non-animal target, no kills.'},{id:'conditional',name:'Low health / conditional effects',description:'Player 20% / 60 HP, target 25%, 29,000 caps, 5 addictions/mutations, 9 Onslaught, condition 200%, half core, 1s spin-up, raw gourmand AV 8; non-animal target, no kills. Fixed hypothetical state, not a gameplay build.'}];
const slotNames={'00024004':'Receiver','0005D4D7':'Magazine','0002249D':'Barrel','0002249F':'Grip / stock','00022499':'Sight','0002249C':'Muzzle','00114364':'Appearance','0005F7C7':'Magazine / cylinder','0014CDA5':'Sight assembly','000498A0':'Magazine / cylinder'};
const effectById=new Map(legendary.filter(e=>e.categories.includes('weapon')).map(e=>[e.id,e]));
const equipmentById=new Map(catalog.filter(e=>e.category==='weapon').map(e=>[e.id,e]));
const range=xs=>({min:Math.min(...xs),max:Math.max(...xs)});
const configOf=(candidate,defaults)=>candidate.configuration??{...defaults,...(candidate.receiver?{'00024004':candidate.receiver}:{}),...(candidate.magazine?{'0005D4D7':candidate.magazine}:{})};
const same=(a,b)=>JSON.stringify(Object.entries(a).sort())===JSON.stringify(Object.entries(b).sort());
export function gradeDpsPairs(pairs){
 if(!pairs.length||pairs.some(p=>!Number.isFinite(p.dps)||p.dps<0||!Number.isFinite(p.baseline)||p.baseline<=0))return null;
 const scores=pairs.map(p=>Math.min(100,methodology.baselineScore*(p.dps/p.baseline)));
 const s=range(scores),lo=gradeFor(s.min),hi=gradeFor(s.max);
 return {scoreRange:s,gradeRange:[lo,hi],label:lo===hi?lo:`${lo}–${hi}`,ratioRange:range(pairs.map(p=>p.dps/p.baseline))};
}
const unknown=(reason,lock=null,scenario='standard')=>({status:'unavailable',reason,lock,scenario,estimatedGrade:null,estimatedDps:null,certifiedGrade:null,certifiedLegalOptimum:null,installedPerformance:null,installedGrade:null,confidence:'Unknown',productionEligible:false});
let shared;
function evidence(){if(shared)return shared;
 const [expanded,ballistic,specialized,limb,acquired,native10,nativeHandmade,extra]=Object.keys(pins).map(loadPinned);
 validateBallistic(ballistic);validateSpecialized(specialized);
 const refs=new Map();const add=(scope,r)=>{const level=r.level??r.native.level;refs.set(`${r.equipmentId}:${level}`,{scope,r,level});};
 expanded.pistols.forEach(r=>add('pistol',r));ballistic.references.forEach(r=>add('ballistic',r));specialized.references.forEach(r=>add('specialized',r));
 if(extra.version!==methodology.gameVersion||extra.productionEligible!==false||extra.masterSha256!==native10.masterSha256)throw Error('Invalid extra ranged evidence');
 extra.references.forEach(r=>add('specialized',r));
 const native=new Map([['weapon:10mm-pistol:45',native10],['weapon:handmade-rifle:45',nativeHandmade]]);
 // Resolve the canonical Handmade ID from catalog rather than creating a new identity.
 const handmade=[...equipmentById.values()].find(x=>x.name==='Handmade Rifle'||x.name==='Handmade');
 if(handmade){native.delete('weapon:handmade-rifle:45');native.set(`${handmade.id}:45`,nativeHandmade);if(!refs.has(`${handmade.id}:45`))refs.set(`${handmade.id}:45`,{scope:'native',r:nativeHandmade.reference,level:45});}
 for(const v of extra.nativeLevels){const key=`${v.equipmentId}:45`,base=native.get(key);if(!base||v.reference.weapon!==base.reference.weapon)throw Error('Invalid exact-level graph');const n={...base,reference:v.reference};native.set(`${v.equipmentId}:${v.reference.level}`,n);refs.set(`${v.equipmentId}:${v.reference.level}`,{scope:'native',r:v.reference,level:v.reference.level});}
 shared={expanded,ballistic,specialized,limb:extra.limbScope,acquired,native,refs};return shared;
}
const memo=new Map();
function models(lock,scenario,e,forceScope){
 const key=`${lock.equipmentId}:${lock.level}`,entry=e.refs.get(key),n=e.native.get(key),i=scenario==='conditional'?1:0;
 if(!entry)return null;
 const ids=lock.effects.map(x=>x.effectId),preview=previewDirectLegendary(e.specialized,ids,scenarios[i]);
 if(n&&(!forceScope||forceScope==='native')){const r=optimizeNative(n,lock.effects,e.expanded,preview);if(r.modeledBestRange){return {scope:'native',defaults:n.defaults,roots:n.roots.map(x=>({root:x.mod.formId,editorId:x.mod.editorId,slot:x.mod.slot})),coverage:{modeled:r.search.fullyModeledCombinations,total:r.search.representedCombinations},population:r.populationSource,blockers:[...r.blockers.slice(0,3),'Automatic cadence uses historical 9.1 × native speed where supported. Rapid scales the modeled rate ×1.25; additional fixed-state damage operands are added once. Not measured timing.'],inactive:lock.effects.filter(x=>Object.hasOwn(preview.inactiveReasons,x.effectId.split(':').at(-1))).map(x=>({effectId:x.effectId,reason:preview.inactiveReasons[x.effectId.split(':').at(-1)]})),cases:r.cases.map(c=>({key:JSON.stringify(c.corner),dps:c.bestDps,config:c.winners[0]?.config,timing:'Native delay / historical automatic cadence hypotheses',cycle:c.winners[0]?.cycle??null,modeled:c.modeledCombinations}))};}}
 const {scope,r}=entry;if(forceScope&&forceScope!==scope)return null;
 let result;if(scope==='pistol')result=evaluatePistolPreview(e.expanded,e.acquired,lock.equipmentId,lock.level,{effects:ids,targetHealthFraction:i?.25:1},preview);
 else if(scope==='ballistic')result=evaluateBallisticRoll(r,ids,contexts[i],e.ballistic,e.limb,preview);
 else if(scope==='specialized')result=evaluateSpecializedRoll(r,ids,scenarios[i],e.specialized,e.limb,preview);
 if(!result)return null;
 const inactive=result.inactiveEffects??lock.effects.filter(x=>Object.hasOwn(preview.inactiveReasons,x.effectId.split(':').at(-1))).map(x=>({effectId:x.effectId,reason:preview.inactiveReasons[x.effectId.split(':').at(-1)]}));
 return {scope,defaults:r.defaults,roots:Object.values(r.choices).flat(),coverage:null,population:scope==='specialized'?'Modeled factory-slot alternatives':'Receiver / magazine candidates; other slots fixed',inactive,blockers:[...(scope==='specialized'?['Only the modeled damage channels; impact, burn, chain and other special behavior may be outside this estimate.',...(r.previewRank?['Rank metadata excluded from nominal exact-level curve calculation; rank-dependent effects and eligibility not verified.']:[])]:[]),'Timing and stacking are theoretical; some roots and interactions are unmodeled. Auto cadence may use 9.1 × native speed; bolt/sequential reload may use historical rate or raw animation. Core charge, startup, capacity rounding and channel scaling are scenario hypotheses.'],cases:result.alternatives.map(a=>{const b=a.best??a.bestEvaluatedCandidate;return {key:a.hypothesis,dps:b?.sustainedDps??null,config:b?configOf(b,r.defaults):null,timing:b?.timing??null,cycle:b?{damagePerAttack:b.damagePerAttack,expectedDamagePerMagazine:b.expectedDamagePerMagazine??null,lastShotExpectedBonus:b.lastShotExpectedBonus??null,projectilesPerAttack:b.projectilesPerAttack??null,magazine:b.capacity,attacksPerSecond:b.attacksPerSecond,reloadSeconds:b.reloadSeconds,startupSeconds:b.startupSeconds??0}:null,modeled:a.candidates.length};})};
}
function getModel(lock,scenario,e,forceScope){const key=JSON.stringify([lock,scenario,forceScope??null]);if(memo.has(key))return memo.get(key);const m=models(lock,scenario,e,forceScope);if(memo.size>=512)memo.delete(memo.keys().next().value);memo.set(key,m);return m;}
export function estimateWeapon(equipmentId,level,effects=[],scenario='standard'){
 if(!previewScenarios.some(x=>x.id===scenario))throw Error('Unknown weapon scenario');
 const lock={equipmentId,level,effects:Array.isArray(effects)?effects.map(x=>({slot:x?.slot??null,effectId:x?.effectId??null})):[]};
 if(!equipmentById.has(equipmentId)||!Number.isSafeInteger(level)||level<1||!Array.isArray(effects)||effects.length>4||effects.some((x,i)=>!x||x.slot!==i+1||effectById.get(x.effectId)?.star!==x.slot)||new Set(effects.map(x=>x.effectId)).size!==effects.length)return unknown('Unresolved identity, exact level or complete legendary roll.',lock,scenario);
 const e=evidence();if(!e.refs.has(`${equipmentId}:${level}`))return unknown('No exact-level native model for this weapon identity yet. No family or level substitution.',lock,scenario);
 const result=getModel(lock,scenario,e);if(!result||!result.cases.length||result.cases.some(c=>c.dps===null||!Number.isFinite(c.dps)))return unknown('Complete legendary roll, timing or damage channel interaction is not supported in this scenario.',lock,scenario);
 const baseline=getModel({...lock,effects:[]},scenario,e,result.scope);
 if(!baseline||baseline.scope!==result.scope||baseline.cases.length!==result.cases.length||result.cases.some((c,i)=>c.key!==baseline.cases[i].key))return {...unknown('No matching nonlegendary benchmark for this model.',lock,scenario),estimatedDps:range(result.cases.map(c=>c.dps))};
 const pairs=result.cases.map((c,i)=>({hypothesis:c.key,dps:c.dps,baseline:baseline.cases[i].dps}));const grade=gradeDpsPairs(pairs);if(!grade)return unknown('No finite positive matched baseline.',lock,scenario);
 const first=result.cases[0];const names=new Map(result.roots.map(r=>[r.root,r.editorId]));const mods=Object.entries(first.config).filter(([slot,id])=>result.defaults[slot]!==id&&slot!=='00114364').map(([slot,id])=>({slot:slotNames[slot]??`Slot ${slot}`,id,editorId:names.get(id)??id}));
 return {status:'estimated',lock,scenario,methodologyId:methodology.id,gameVersion:methodology.gameVersion,scope:result.scope,population:result.population,estimatedGrade:grade,estimatedDps:range(pairs.map(p=>p.dps)),baselineDps:range(pairs.map(p=>p.baseline)),confidence:!lock.effects.some(e=>e.effectId==='effect:w:2:explosive')&&result.coverage&&result.coverage.modeled/result.coverage.total>=.8&&grade.gradeRange[0]===grade.gradeRange[1]?'Limited · consistent model grade':'Low · partial model',coverage:result.coverage,modeledCandidates:result.cases.map(c=>c.modeled),candidateMods:mods,chosenHypothesis:first.key,chosenDps:first.dps,cycle:first.cycle,timing:first.timing,alternativeWinners:result.cases.some(c=>!same(c.config,first.config)),inactiveEffects:result.inactive,assumptions:methodology.assumptions,limitations:result.blockers,pairs,certifiedGrade:null,certifiedLegalOptimum:null,installedPerformance:null,installedGrade:null,productionEligible:false};
}
export function estimateOwned(item,scenario='standard'){
 if(item.category!=='weapon')return null;const c=resolveConfiguration(item);
 if(item.stars===null||item.stars!==item.effects.length||item.stars!==c.effects.length||c.unresolved.some(x=>x==='invalid_or_duplicate_effect'||x==='star_count'||x.startsWith('effect_slot_'))||item.flags?.hasUniqueEffect===true&&!equipmentById.get(c.equipmentId)?.unique)return unknown('Incomplete legendary roll or unidentified intrinsic effect.',{equipmentId:c.equipmentId,level:c.level,effects:c.effects},scenario);
 return estimateWeapon(c.equipmentId,c.level,c.effects,scenario);
}
let catalogPreview;
export function previewCatalog(){if(catalogPreview)return structuredClone(catalogPreview);const e=evidence();catalogPreview={methodology,scenarios:previewScenarios,weapons:[...equipmentById.values()].map(w=>{const levels=[...e.refs.keys()].filter(k=>k.startsWith(w.id+':')).map(k=>Number(k.split(':').at(-1))).sort((a,b)=>a-b);return {id:w.id,name:w.name,levels,modeledLevels:levels.filter(l=>estimateWeapon(w.id,l).status==='estimated')};}).sort((a,b)=>a.name.localeCompare(b.name)),effects:[...effectById.values()].map(e=>({id:e.id,name:e.name,slot:e.star})).sort((a,b)=>a.name.localeCompare(b.name))};return structuredClone(catalogPreview);}
