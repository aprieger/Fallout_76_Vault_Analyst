/** Inventory-independent, read-only native candidate optimization.
 * Arithmetic equivalence is not legality equivalence. Unresolved legal leaves
 * are visited by the shared optimizer, never counted as legal. */
import {readFileSync} from 'node:fs';
import {searchOrdinaryConfigurations,validateLockedWeapon} from './dist/weapon-optimizer.js';
import {candidateCycleDps} from './dist/weapon-models.js';
import {percentFactor,evaluateExpanded} from './dist/weapon-expanded.js';
const assert=(v,m)=>{if(!v)throw Error(m)};
const knownEffects=new Map(JSON.parse(readFileSync(new URL('./data/effects.json',import.meta.url),'utf8')).filter(e=>e.categories.includes('weapon')).map(e=>[e.id,e.star]));
const hex=x=>typeof x==='string'&&/^[0-9A-F]{8}$/.test(x);
const E=(slot,id)=>`effect:w:${slot}:${id}`;
const allowed=new Set([E(1,'quad'),E(1,'executioners'),E(1,'anti-armor'),E(2,'last-shot'),E(2,'rapid'),E(2,'vital'),E(3,'swift')]);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const pins={WEAP:'c542b7cb7feb99ea8b93788238a651cb6825bd7f827511cbe1a9976547e0fe6e',OMOD:'a0bfd72096a746fefc53420a7615d30262ea87794599418890f179800528f93d',KYWD:'0c84f9bedd57e88f08acc5103ca22cff269338dc41dc30a2bb986f9e77232289'};
export function buildCandidateGraph(native){
 assert(native.schemaVersion===1&&native.version==='1.7.28.16'&&native.masterSha256==='d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed'&&native.archiveSha256==='e950f3db3fce2dd8c86383c31206d0ac7840f7236bf9ab520261ef07c102b606'&&Object.entries(pins).every(([k,v])=>native.snapshotHashes[k]===v)&&native.populationComplete===false&&native.productionEligible===false,'Wrong native research pins');
 const ids=new Set();const slots=new Map();const groups=new Map();
 for(const row of native.roots){const {mod:m,trace:t}=row;assert(hex(m.formId)&&hex(m.slot)&&!ids.has(m.formId)&&m.legal===null&&m.kind==='WEAP'&&t.root===m.formId&&t.rootHash===m.hash&&t.slot===m.slot,'Invalid native root');ids.add(m.formId);if(!slots.has(m.slot))slots.set(m.slot,new Map());
  // Retain exact numeric provenance and topology. Unknown roots are never merged.
  const sig=JSON.stringify([m.childSlots.slice().sort(),t.conditionalProjection??null,t.blocker===null?t.operations:m.formId]);const by=slots.get(m.slot);let g=by.get(sig);
  if(!g){g={representative:m.formId,members:[],slot:m.slot,childSlots:m.childSlots.slice().sort(),trace:t};by.set(sig,g);groups.set(m.formId,g);}g.members.push(m.formId);
 }
 assert(Object.entries(native.defaults).every(([s,m])=>slots.has(s)&&ids.has(m)),'Missing factory slot/root');
 // Topological sort of all represented ordinary slots, not a hardcoded weapon order.
 const order=[];const pending=new Set(slots.keys());while(pending.size){const available=[...pending].sort().filter(s=>![...pending].some(parent=>[...slots.get(parent).values()].some(g=>g.childSlots.includes(s))));assert(available.length,'Cyclic native ordinary slots');for(const s of available){order.push(s);pending.delete(s);}}
 const rootSlots=native.nativeRootSlots.filter(s=>slots.has(s));assert(rootSlots.length>0&&order.every(s=>rootSlots.includes(s)||[...groups.values()].some(g=>g.childSlots.includes(s))),'Unreachable ordinary slot');
 const graph={rootSlots,slots:order.map(s=>({id:s,options:[...slots.get(s).values()].map(g=>({modId:g.representative,requires:[],excludes:[],addsSlots:g.childSlots.filter(x=>slots.has(x)),removesSlots:[]}))}))};
 return {graph,groups};
}
const corners=Array.from({length:8},(_,i)=>({capacity:i&4?'compound-percent':'additive-percent',reload:i&2?'compound-percent':'additive-percent',last:i&1?'adjusted':'base'}));
/** Shared direct physical magazine model. No new automatic cadence is inferred
 * from another weapon. Known scoped interpretations are not runtime bounds. */
export function projectCycle(ref,ops,lock,corner,rollEvidence,preview){
 const n=ref.raw;const has=x=>lock.effects.some(e=>e.effectId===x);const is10mm=ref.weapon==='00004822';
 if(ref.channels.length!==1||ref.channels[0].channel!=='CVT0'||n.intrinsicFields.length||n.ammoUnitsPerAttack!==1||n.projectiles!==1||n.conditionScaling||n.damageMultiplier!==1||n.speed!==1||n.projectileOverrideId!=='00000000'||!n.keywords.includes('WeaponTypeBallistic')||n.weaponType!==9||n.flags!==256||lock.effects.some(e=>preview?!preview.known.includes(e.effectId):!allowed.has(e.effectId))||(!is10mm&&lock.effects.length&&(!preview||!lock.effects.every(e=>preview.known.includes(e.effectId)))))return null;
 const by=k=>ops.filter(o=>o.property===k).map(o=>o.value);const allSpeed=ops.filter(o=>o.property===0);const set=allSpeed.filter(o=>o.function===0),scale=allSpeed.filter(o=>o.function===1);const auto=by(25).length===1&&by(25)[0]===1;
 if(ops.some(o=>![0,4,12,25,28,61,65,76,77,80,94,106].includes(o.property))||[4,25,28,106].some(k=>by(k).length>1)||set.length>1||scale.length>1||by(25).some(v=>v!==1)||new Set(ops.map(o=>o.record+':'+o.offset)).size!==ops.length)return null;
 // Decoder validates exact ammo/projectile/enchantment/actor-value layouts;
 // non-10mm special operations are not transferred from 10mm by analogy.
 if(!is10mm&&ops.some(o=>[61,65,77,80,94].includes(o.property)))return null;
 if(scale.length&&(!is10mm||scale[0].record!=='004709B1'))return null;
 if(auto&&((!is10mm&&!preview)||set.length!==1||by(4).length)||!auto&&set.length||!auto&&has(E(2,'rapid'))&&!preview?.allowManualRapid)return null;
 const scaleFactor=scale.length?1+scale[0].value:1;
 const rate=auto?9.1*set[0].value*scaleFactor*(has(E(2,'rapid'))?1.25:1):scaleFactor*(has(E(2,'rapid'))?1.25:1)/(n.attackDelaySeconds*percentFactor(by(4),corner.capacity));
 const capacity=n.capacityUnits*percentFactor([...by(12),...(has(E(1,'quad'))?[3]:[])],corner.capacity);if(!Number.isSafeInteger(capacity)||capacity<1)return null;
 const reload=n.reloadAnimationSeconds/(n.reloadSpeed*percentFactor([...by(76),...(has(E(3,'swift'))?[Math.fround(.15)]:[])],corner.reload));
 // Fixed full-health, non-Scorched target: Executioner's inactive, Vital
 // inactive, armor penetration irrelevant at zero resistance. Last Shot uses
 // one expected bonus per full magazine, never every shot.
 const base=ref.channels[0].point*percentFactor(by(28),corner.capacity),damage=base*(1+sum(by(106))+(preview?sum(lock.effects.map(e=>preview.bonuses[e.effectId.split(':').at(-1)]??0)):0));
 const totalDamage=damage+(has(E(2,'explosive'))&&preview?.explosiveRatio?(corner.last==='base'?base:damage)*preview.explosiveRatio:0);
 const last=has(E(2,'last-shot'))?(corner.last==='base'?base:damage)*rollEvidence.lastShot.chance.value/100*rollEvidence.lastShot.bonus:0;
 return {kind:'magazine',damagePerAttack:(totalDamage*capacity+last)/capacity,attacksPerSecond:rate,magazine:capacity,reloadSeconds:reload,startupSeconds:0};
}
export function optimizeNative(native,effects,expanded,preview){
 // Reuse existing native legendary evidence validation, not a new source of effects.
 evaluateExpanded(expanded);
 const ref=native.reference,lock={equipmentId:ref.equipmentId,level:ref.level,variantId:null,intrinsicMechanicIds:[],effects};validateLockedWeapon(lock);assert(lock.effects.every(e=>knownEffects.get(e.effectId)===e.slot),'Unknown legendary effect or wrong star slot');
 assert(ref.status==='reference-only'&&ref.grade===null&&ref.productionEligible===false&&ref.templateScope==='native-default'&&ref.trace.blockers.length===0&&ref.curveBlockers.length===0&&ref.raw.intrinsicFields.length===0,'Unresolved native reference');
 const {graph,groups}=buildCandidateGraph(native);const cases=corners.map(c=>({corner:c,modeledGroups:0,modeledCombinations:0,unknownCombinations:0,bestDps:null,winners:[]}));let combinations=0;let groupsWithAnyModel=0;let fullyModeledCombinations=0;const reasons={};let maximin=null,robustWinners=[],upper=null;
 const legalSearch=searchOrdinaryConfigurations(lock,graph,()=>null,()=>null,1000000,(_fixed,config)=>{
  const picked=Object.values(config).map(m=>groups.get(m));assert(picked.every(Boolean),'Unknown grouped root');const weight=picked.reduce((n,g)=>n*g.members.length,1);assert(Number.isSafeInteger(weight),'Unsafe multiplicity');combinations+=weight;
  const blocker=picked.find(g=>g.trace.blocker!==null)?.trace.blocker;const ops=picked.flatMap(g=>g.trace.operations);let any=false,all=true;const values=[];
  for(const c of cases){const cycle=blocker?null:projectCycle(ref,ops,lock,c.corner,expanded.rollEvidence,preview);
   if(!cycle){c.unknownCombinations+=weight;all=false;continue;}any=true;c.modeledGroups++;c.modeledCombinations+=weight;
   const dps=candidateCycleDps(cycle);values.push(dps);const winner={config,representedCombinations:weight,cycle};
   if(c.bestDps===null||dps>c.bestDps){c.bestDps=dps;c.winners=[winner];}else if(dps===c.bestDps)c.winners.push(winner);
  }
  if(any)groupsWithAnyModel++;if(all){fullyModeledCombinations+=weight;const lo=Math.min(...values),hi=Math.max(...values);upper=upper===null?hi:Math.max(upper,hi);if(maximin===null||lo>maximin){maximin=lo;robustWinners=[config];}else if(lo===maximin)robustWinners.push(config);}else {const reason=blocker??'unsupported_cycle_or_effect';reasons[reason]=(reasons[reason]??0)+weight;}
 });
 const range=cases.every(c=>c.bestDps!==null)?{min:Math.min(...cases.map(c=>c.bestDps)),max:Math.max(...cases.map(c=>c.bestDps))}:null;
 const winnerKeys=cases.map(c=>new Set(c.winners.map(w=>JSON.stringify(w.config))));const common=cases[0].winners.filter(w=>winnerKeys.every(s=>s.has(JSON.stringify(w.config)))).map(w=>w.config);
 return {status:'native-ordinary-optimizer-research',version:native.version,masterSha256:native.masterSha256,lock,scenario:preview?`ideal physical direct-hit, fixed target health ${preview.targetHealth}, zero resistance, non-Scorched, no crits/buffs/bash/falloff, full magazines; provisional effect/rate hypotheses`:'ideal physical direct-hit, full health, zero resistance, non-Scorched, no crits/buffs/bash/falloff, full magazines',populationSource:native.populationSource,discoveredCandidates:native.discoveredCandidates,includedRoots:native.roots.length,omittedByRelationship:native.omittedByRelationship,structuralEvidence:native.structuralEvidence,unmodeledNativeRootSlots:native.nativeRootSlots.filter(s=>!graph.rootSlots.includes(s)),recipeCount:native.recipeCount,groups:[...groups.values()].map(({trace,...g})=>({...g,traceBlocker:trace.blocker,conditionalProjection:trace.conditionalProjection??null})),search:{...legalSearch,representedCombinations:combinations,groupsWithAnyModel,fullyModeledCombinations,unmodeledCombinations:combinations-fullyModeledCombinations,blockerCounts:reasons},cases,commonCandidateWinners:common,modeledBestRange:range,conditionalBounds:{maximinDps:maximin,upperDps:upper,maximinConfigurations:robustWinners,scope:preview?.explosiveRatio?'Fully modeled groups only; base/adjusted explosion and stacking alternatives, not a runtime or legality bound.':'Fully modeled groups only; fixed damage and cadence, independent capacity/reload/last-shot input intervals between declared endpoints. For each fixed choice DPS is monotone in reload and last bonus; its capacity derivative has constant sign at fixed other inputs, so extrema occur at corners. Not a legal feasibility or runtime bound.'},certifiedLegalOptimum:null,definitiveGrade:null,installedPerformance:null,installedGrade:null,productionEligible:false,blockers:['Player obtainability, exact co-occurrence, nonordinary native slots and omitted candidate population are not reviewed. All visited groups have unresolved legality.','Arithmetic grouping does not prove that each member is legal or behaviorally equivalent beyond this scenario.','Capacity/reload/Last Shot corners are conditional model bounds only; cadence, reload animation and other runtime semantics remain unreviewed.','No independent reviewed calibration anchors or held-out results; reviewed grade not eligible.']};
}
