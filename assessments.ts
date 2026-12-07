import type {Equipment, Legendary, VerificationStamp} from './knowledge.js';
import {isObject,nonempty,uniqueStrings,scoreNumber,unitNumber,inList,validateStamp,freshness} from './knowledge.js';
export type AssessedDimension='combat'|'trade'|'collectibility'|'utility';
export interface DimensionAssessment {
 id:string; equipmentId:string; effectIds:string[]; dimension:AssessedDimension;
 itemLevel:number; configuration:string|null; rulesetVersion:string; scopeNote:string;
 methodologyId:string; methodology:string; value:number; confidence:number;
 verification:VerificationStamp; moderationStatus:'pending'|'approved'|'rejected'; rationale:string;
}
export interface AssessmentKnowledge {revision:string; records:DimensionAssessment[]}
export interface DimensionScore {value:number|null; confidence:number; explanation:string[]; sourceIds:string[]; ruleIds:string[]; evidenceIds:string[]}
export const unknownScore=(explanation:string,sourceIds:string[]=[],ruleIds:string[]=[]):DimensionScore=>({value:null,confidence:0,explanation:[explanation],sourceIds,ruleIds,evidenceIds:[]});
export interface AssessmentContext{gameVersion:string|null;evaluatedAt:string;maxAgeDays:number;minConfidence:number;allowedMethodologies:string[];conflictDelta:number;rulesetVersion:string;itemLevel:number|null;configuration:string|null;configurationKnown:boolean}
export function validateAssessments(v:unknown,items:Equipment[],effects:Legendary[],sourceIds:ReadonlySet<string>):string[]{
 if(!isObject(v)||!nonempty(v.revision)||!Array.isArray(v.records))return ['Invalid dimension assessment dataset'];const errors:string[]=[];const ids=new Set<string>();const itemMap=new Map(items.map(i=>[i.id,i]));const effectMap=new Map(effects.map(e=>[e.id,e]));
 for(const r of v.records){if(!isObject(r)||!nonempty(r.id)){errors.push('Invalid assessment');continue;}if(ids.has(r.id))errors.push('Duplicate assessment: '+r.id);ids.add(r.id);const i=typeof r.equipmentId==='string'?itemMap.get(r.equipmentId):undefined;
  if(!i||typeof r.itemLevel!=='number'||!Number.isSafeInteger(r.itemLevel)||r.itemLevel<0||!(r.configuration===null||nonempty(r.configuration))||!nonempty(r.rulesetVersion)||!nonempty(r.scopeNote)||(i&&Object.keys(i.configurations).length>0&&(r.configuration===null||!Object.values(i.configurations).includes(r.configuration as string)))||!uniqueStrings(r.effectIds)||r.effectIds.length>4||r.effectIds.some(id=>{const e=effectMap.get(id);return !e||!i||!e.categories.includes(i.category);})||!inList(r.dimension,['combat','trade','collectibility','utility'])||!nonempty(r.methodologyId)||!nonempty(r.methodology)||!scoreNumber(r.value)||!unitNumber(r.confidence)||!inList(r.moderationStatus,['pending','approved','rejected'])||!nonempty(r.rationale))errors.push('Invalid assessment scope: '+r.id);
  if(uniqueStrings(r.effectIds)){const slots=r.effectIds.map(id=>effectMap.get(id)?.star);if(slots.some(x=>x===undefined)||new Set(slots).size!==slots.length||slots.some((_,j)=>!slots.includes((j+1) as 1|2|3|4)))errors.push('Assessment effect slots are inconsistent: '+r.id);}
  errors.push(...validateStamp(r.verification,sourceIds,'assessment/'+r.id));
 }
 return errors;
}
/** Exact canonical item + full roll, no extrapolation to other rolls or dimensions. */
export function scoreAssessment(records:readonly DimensionAssessment[],dimension:AssessedDimension,equipmentId:string|null,effectIds:string[],resolved:boolean,context:AssessmentContext):{score:DimensionScore;conflict:boolean;issue:string|null}{
 if(!equipmentId||!resolved||context.itemLevel===null||!Number.isSafeInteger(context.itemLevel)||context.itemLevel<0||!context.configurationKnown)return {score:unknownScore('Exact item, full effect roll, level or configuration unresolved.'),conflict:false,issue:'unresolved'};
 const key=effectIds.slice().sort().join('\u0000');const scoped=records.filter(r=>r.dimension===dimension&&r.equipmentId===equipmentId&&r.itemLevel===context.itemLevel&&r.configuration===context.configuration&&r.rulesetVersion===context.rulesetVersion&&r.effectIds.slice().sort().join('\u0000')===key).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 const sources=[...new Set(scoped.flatMap(r=>r.verification.sourceIds))].sort();const evidenceIds=scoped.map(r=>r.id);
 const no=(reason:string,issue:string,conflict=false)=>({score:{...unknownScore(reason,sources,['assessment.exact-roll']),evidenceIds},conflict,issue});
 if(!scoped.length)return no('No reviewed assessment scoped to this dimension, exact roll, level, configuration and ruleset.','missing');
 const approved=scoped.filter(r=>r.moderationStatus==='approved'&&context.allowedMethodologies.includes(r.methodologyId));if(!approved.length)return no('No approved assessment methodology.','unreviewed');
 const fresh=approved.filter(r=>freshness(r.verification,context.gameVersion,context.evaluatedAt,context.maxAgeDays)==='current');if(!fresh.length||fresh.length!==approved.length)return no('Assessment evidence is stale or incomplete.','stale');
 if(fresh.some(r=>r.confidence<context.minConfidence))return no('Assessment confidence below minimum.','low-confidence');
 if(new Set(fresh.map(r=>r.methodologyId)).size>1||Math.max(...fresh.map(r=>r.value))-Math.min(...fresh.map(r=>r.value))>context.conflictDelta)return no('Exact-roll assessments conflict or use incomparable methodologies.','conflict',true);
 return {score:{value:fresh.reduce((n,r)=>n+r.value,0)/fresh.length,confidence:Math.min(...fresh.map(r=>r.confidence)),explanation:fresh.map(r=>`${r.id}: ${r.rationale} (method ${r.methodologyId}; scope: ${r.scopeNote})`),sourceIds:[...new Set(fresh.flatMap(r=>r.verification.sourceIds))].sort(),ruleIds:['assessment.exact-roll'],evidenceIds:fresh.map(r=>r.id)},conflict:false,issue:null};
}
