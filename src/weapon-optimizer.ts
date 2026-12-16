/** Inventory-independent ordinary modification optimization. No publication or action eligibility. */
import {assertSafeJson,id,requireValid,strings} from './foundation-validation.js';
import {canonicalJson} from './snapshot-evaluation.js';
import {candidateCycleDps,type WeaponCycle} from './weapon-models.js';
export interface LockedWeapon {equipmentId:string;level:number;variantId:string|null;intrinsicMechanicIds:string[];effects:{slot:1|2|3|4;effectId:string}[]}
export function validateLockedWeapon(lock:LockedWeapon):void{
 assertSafeJson(lock);requireValid(id(lock.equipmentId)&&Number.isSafeInteger(lock.level)&&lock.level>0&&(lock.variantId===null||id(lock.variantId))&&strings(lock.intrinsicMechanicIds)&&Array.isArray(lock.effects)&&lock.effects.length<=4&&lock.effects.every((e,i)=>e.slot===i+1&&id(e.effectId))&&new Set(lock.effects.map(e=>e.effectId)).size===lock.effects.length,'Invalid locked weapon identity or legendary roll');
}
export function lockedWeaponKey(lock:LockedWeapon):string{
 validateLockedWeapon(lock);return canonicalJson([lock.equipmentId,lock.level,lock.variantId,lock.intrinsicMechanicIds,lock.effects]);
}
export interface SlotOption {modId:string|null;requires:string[];excludes:string[];addsSlots:string[];removesSlots:string[]}
export interface OrdinarySlot {id:string;options:SlotOption[]}
export interface OrdinaryGraph {rootSlots:string[];slots:OrdinarySlot[]}
export interface SearchResult {visited:number;legal:number;illegal:number;unresolvedLegality:number;unresolvedMechanics:number;truncated:boolean;bestEvaluatedDps:number|null;winners:Record<string,string|null>[];completeWithinGraph:boolean;grade:null;productionEligible:false}
/** Search graph ordered parent-before-child. An absent/inactive slot is not an
 * empty installed mod. Unknown legality and unknown cycle inputs both block
 * completeness. The caller must separately review graph population/semantics. */
export function searchOrdinaryConfigurations(lock:LockedWeapon,graph:OrdinaryGraph,legal:(lock:LockedWeapon,config:Readonly<Record<string,string|null>>)=>boolean|null,cycle:(lock:LockedWeapon,config:Readonly<Record<string,string|null>>)=>WeaponCycle|null,limit=100000,onUnresolved?:(lock:LockedWeapon,config:Readonly<Record<string,string|null>>)=>void):SearchResult{
 validateLockedWeapon(lock);assertSafeJson(graph);requireValid(Number.isSafeInteger(limit)&&limit>0&&limit<=1000000&&strings(graph.rootSlots)&&Array.isArray(graph.slots)&&graph.slots.length<=64&&strings(graph.slots.map(s=>s.id)),'Invalid graph or search limit');
 const positions=new Map(graph.slots.map((s,i)=>[s.id,i]));requireValid(graph.rootSlots.every(s=>positions.has(s)),'Unknown root slot');
 const allMods=graph.slots.flatMap(s=>s.options.filter(o=>o.modId!==null).map(o=>o.modId!));requireValid(strings(allMods),'Duplicate or invalid mod IDs');
 for(const [i,s] of graph.slots.entries()){
  requireValid(Array.isArray(s.options)&&s.options.length>0&&s.options.filter(o=>o.modId===null).length<=1,'Empty or ambiguous slot options');
  const earlier=graph.slots.slice(0,i).flatMap(s=>s.options.map(o=>o.modId));
  for(const o of s.options){requireValid((o.modId===null||id(o.modId))&&strings(o.requires)&&strings(o.excludes)&&o.requires.every(m=>earlier.includes(m)&&!o.excludes.includes(m))&&o.excludes.every(m=>earlier.includes(m))&&strings(o.addsSlots)&&strings(o.removesSlots)&&[...o.addsSlots,...o.removesSlots].every(k=>positions.has(k)&&positions.get(k)!>i)&&o.addsSlots.every(k=>!o.removesSlots.includes(k)),'Invalid or forward/cyclic slot dependency');}
 }
 const out:SearchResult={visited:0,legal:0,illegal:0,unresolvedLegality:0,unresolvedMechanics:0,truncated:false,bestEvaluatedDps:null,winners:[],completeWithinGraph:false,grade:null,productionEligible:false};
 const fixed=structuredClone(lock),g=structuredClone(graph);let nodes=0;const maxNodes=limit*(g.slots.length+1)+1;
 function walk(i:number,active:Set<string>,selected:Set<string>,cfg:Record<string,string|null>){
  if(out.truncated)return;
  if(++nodes>maxNodes){out.truncated=true;return;}
  if(i===g.slots.length){
   if(out.visited===limit){out.truncated=true;return;}out.visited++;
   const verdict=legal(structuredClone(fixed),structuredClone(cfg));requireValid(verdict===true||verdict===false||verdict===null,'Invalid legality verdict');
   if(verdict===false){out.illegal++;return;}if(verdict===null){out.unresolvedLegality++;onUnresolved?.(structuredClone(fixed),structuredClone(cfg));return;}out.legal++;
   const model=cycle(structuredClone(fixed),structuredClone(cfg));if(model===null){out.unresolvedMechanics++;return;}
   const value=candidateCycleDps(model);
   if(out.bestEvaluatedDps===null||value>out.bestEvaluatedDps){out.bestEvaluatedDps=value;out.winners=[structuredClone(cfg)];}else if(value===out.bestEvaluatedDps)out.winners.push(structuredClone(cfg));return;
  }
  const s=g.slots[i];if(!active.has(s.id)){walk(i+1,active,selected,cfg);return;}
  for(const o of s.options){if(out.truncated)break;if(o.requires.some(m=>!selected.has(m))||o.excludes.some(m=>selected.has(m)))continue;
   const next=new Set(active);o.removesSlots.forEach(k=>next.delete(k));o.addsSlots.forEach(k=>next.add(k));const picked=new Set(selected);if(o.modId!==null)picked.add(o.modId);
   walk(i+1,next,picked,{...cfg,[s.id]:o.modId});
  }
 }
 walk(0,new Set(g.rootSlots),new Set(),{});
 out.completeWithinGraph=!out.truncated&&out.unresolvedLegality===0&&out.unresolvedMechanics===0&&out.bestEvaluatedDps!==null;return out;
}
/** Exact reviewer binding, not a declaration by the inventory importer. */
export interface OptimizationReference extends LockedWeapon {id:string;installedModIds:string[];legalityClaimId:string}
export function optimizedPopulationBinding(lock:LockedWeapon,references:readonly OptimizationReference[],patch:string,planBinding:string):string{
 const key=lockedWeaponKey(lock);requireValid(references.length>0&&strings(references.map(r=>r.id))&&references.every(r=>lockedWeaponKey(r)===key&&strings(r.installedModIds)&&id(r.legalityClaimId))&&id(patch)&&id(planBinding),'Invalid reviewed population binding');
 return 'optimized-population-v1:'+canonicalJson([key,[...references].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0).map(r=>[r.id,r.installedModIds,r.legalityClaimId]),patch,planBinding]);
}
