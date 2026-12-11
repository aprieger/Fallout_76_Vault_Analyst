import type {Equipment, Legendary, EquipmentCategory, VerificationStamp} from './knowledge.js';
import {freshness, isObject, nonempty, inList, categories, uniqueStrings, validateStamp} from './knowledge.js';
export type CompatibilityStatus = 'compatible' | 'incompatible' | 'unknown';
export interface CompatibilityRule {
  id: string; effectId: string | null; equipmentId: string | null;
  category: EquipmentCategory | null; equipmentSlot: string | null; requiredTags: string[];
  star: 1 | 2 | 3 | 4 | null; outcome: 'compatible' | 'incompatible';
  scope: 'all-items-in-category' | 'specific-item' | 'historical-reference';
  verification: VerificationStamp; reason: string;
  supersedesRuleIds?: string[];
}
export interface CompatibilityKnowledge {revision: string; rules: CompatibilityRule[]}
export interface CompatibilityFinding {
  slot: number; effectId: string | null; status: CompatibilityStatus;
  catalogStatus: CompatibilityStatus; confidence: number; ruleIds: string[];
  sourceIds: string[]; verification: VerificationStamp[]; reasons: string[];
  conflict: boolean;
}
export interface CompatibilityContext {gameVersion: string | null; evaluatedAt: string; maxAgeDays: number}
export function validateCompatibility(v: unknown, items: Equipment[], effects: Legendary[], sources: ReadonlySet<string>): string[] {
  if(!isObject(v)||!nonempty(v.revision)||!Array.isArray(v.rules))return ['Invalid compatibility dataset'];
  const out:string[]=[];const ids=new Set<string>();const itemMap=new Map(items.map(i=>[i.id,i]));const effectMap=new Map(effects.map(e=>[e.id,e]));
  for(const r of v.rules){
    if(!isObject(r)||!nonempty(r.id)){out.push('Invalid compatibility rule');continue;}
    if(ids.has(r.id))out.push('Duplicate compatibility rule: '+r.id);ids.add(r.id);
    const e=typeof r.effectId==='string'?effectMap.get(r.effectId):undefined;
    const i=typeof r.equipmentId==='string'?itemMap.get(r.equipmentId):undefined;
    if((r.effectId!==null&&!e)||(r.equipmentId!==null&&!i)||(r.category!==null&&!inList(r.category,categories))||(r.equipmentSlot!==null&&!nonempty(r.equipmentSlot))||!uniqueStrings(r.requiredTags)||(r.star!==null&&![1,2,3,4].includes(r.star as number))||!inList(r.outcome,['compatible','incompatible'])||!inList(r.scope,['all-items-in-category','specific-item','historical-reference'])||!nonempty(r.reason))out.push('Invalid compatibility selectors: '+r.id);
    if(r.scope==='specific-item'&&!i)out.push('Specific compatibility rule requires item: '+r.id);
    if(r.scope==='all-items-in-category'&&(!nonempty(r.category)||r.equipmentId!==null))out.push('Category rule must have a category and no item: '+r.id);
    if(r.outcome==='compatible'&&(!e||r.star!==e.star||(!i&&r.category===null)||(i&&!e.categories.includes(i.category))||(nonempty(r.category)&&!e.categories.includes(r.category as EquipmentCategory))))out.push('Allow rule contradicts canonical scope: '+r.id);
    if(i&&r.category!==null&&i.category!==r.category)out.push('Conflicting compatibility selectors: '+r.id);
    if(i&&r.equipmentSlot!==null&&i.slot!==r.equipmentSlot)out.push('Conflicting equipment slot: '+r.id);
    out.push(...validateStamp(r.verification,sources,'compatibility/'+r.id));
    if(r.scope==='historical-reference'&&isObject(r.verification)&&r.verification.status==='verified')out.push('Historical rule cannot assert current compatibility: '+r.id);
  }
  if(Array.isArray(v.rules))for(const r of v.rules){
    if(!isObject(r)||r.supersedesRuleIds===undefined)continue;
    if(!uniqueStrings(r.supersedesRuleIds)||!r.supersedesRuleIds.length||r.scope!=='specific-item'||r.effectId===null||r.star===null){out.push('Invalid explicit compatibility exception');continue;}
    for(const target of r.supersedesRuleIds){const g=v.rules.find(x=>isObject(x)&&x.id===target);const item=typeof r.equipmentId==='string'?itemMap.get(r.equipmentId):undefined;
      if(!g||g.scope!=='all-items-in-category'||g.outcome===r.outcome||!item||g.category!==item.category||(g.effectId!==null&&g.effectId!==r.effectId)||(g.star!==null&&g.star!==r.star)||(g.equipmentSlot!==null&&g.equipmentSlot!==item.slot)||!Array.isArray(g.requiredTags)||!g.requiredTags.every((t:unknown)=>typeof t==='string'&&item.tags.includes(t)))out.push('Invalid compatibility exception target: '+target);
    }
  }
  return out;
}
/** Catalog contradictions are not a claim that a legacy or unusual game item is impossible. */
export function checkCompatibility(item: Equipment | undefined, effect: Legendary | undefined, slot: number, rules: readonly CompatibilityRule[], context: CompatibilityContext): CompatibilityFinding {
  const base: CompatibilityFinding={slot,effectId:effect?.id??null,status:'unknown',catalogStatus:'unknown',confidence:0,ruleIds:[],sourceIds:[],verification:[],reasons:[],conflict:false};
  if(!item||!effect){base.reasons.push('Item or effect identity unresolved.');return base;}
  base.sourceIds=[...new Set([...item.sourceIds,...effect.sourceIds])];
  const matched=rules.filter(r=>(r.effectId===null||r.effectId===effect.id)&&(r.equipmentId===null||r.equipmentId===item.id)&&(r.category===null||r.category===item.category)&&(r.equipmentSlot===null||r.equipmentSlot===item.slot)&&(r.star===null||r.star===slot)&&r.requiredTags.every(t=>item.tags.includes(t))).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  base.ruleIds=matched.map(r=>r.id);base.sourceIds=[...new Set([...base.sourceIds,...matched.flatMap(r=>r.verification.sourceIds)])].sort();base.verification=matched.map(r=>r.verification);
  for(const r of matched)base.reasons.push(`${r.id}: ${r.reason}`);
  if(![1,2,3,4].includes(slot)||slot!==effect.star||!effect.categories.includes(item.category)){
    base.status='incompatible';base.catalogStatus='incompatible';base.confidence=1;base.reasons.push('Slot or category contradicts the scoped catalog identity; not a verified claim about every possible legacy roll.');return base;
  }
  if(effect.tags.length&&!effect.tags.some(t=>item.tags.includes(t))){
    if((effect.tags.includes('melee')&&item.tags.includes('ranged'))||(effect.tags.includes('ranged')&&item.tags.includes('melee'))){base.catalogStatus='incompatible';base.status='incompatible';base.confidence=1;base.reasons.push('Catalog weapon-subtype contradiction.');}
    else base.reasons.push('Required weapon subtype not established.');
    return base;
  }
  base.catalogStatus='compatible';
  if(effect.status==='retired'||effect.status==='legacy'){base.reasons.push('Retired or legacy effect; current eligibility unknown.');return base;}
  const current=matched.filter(r=>r.scope!=='historical-reference'&&freshness(r.verification,context.gameVersion,context.evaluatedAt,context.maxAgeDays)==='current');
  const suppressed=new Set(current.filter(r=>r.scope==='specific-item'&&r.effectId===effect.id&&r.star===slot).flatMap(r=>r.supersedesRuleIds??[]));
  const live=current.filter(r=>!(r.scope==='all-items-in-category'&&suppressed.has(r.id)));
  if(current.length!==live.length)base.reasons.push('Explicit current item-specific exception supersedes listed category rules.');
  if(new Set(live.map(r=>r.outcome)).size>1){base.conflict=true;base.reasons.push('Current compatibility rules conflict; manual review required.');return base;}
  if(live.some(r=>r.outcome==='incompatible')){base.status='incompatible';base.confidence=1;return base;}
  if(item.unique||item.specialMechanics.length||item.restrictions?.length){
    if(!live.some(r=>r.outcome==='compatible'&&r.scope==='specific-item')){base.reasons.push('Named item or special restriction requires explicit item-specific eligibility.');return base;}
  }
  if(live.some(r=>r.outcome==='compatible')){base.status='compatible';base.confidence=1;return base;}
  base.reasons.push('Category/slot match alone does not establish current item-specific compatibility.');return base;
}
