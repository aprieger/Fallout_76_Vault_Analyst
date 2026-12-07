import type {EquipmentCategory, Legendary, Source} from './knowledge.js';
import {inList, isDate, isObject, nonempty, unitNumber, scoreNumber, uniqueStrings, legendaryCategories} from './knowledge.js';
export type Tier = 'S'|'A'|'B'|'C'|'D';
export interface ScoreMethodology {id:string; description:string; scale:'0-100'; referenceUrl:string}
export interface CommunityRating {
  id:string; effectId:string; category:EquipmentCategory; archetypeId:string; tier:Tier;
  score:number|null; methodology:ScoreMethodology|null; sourceId:string;
  sourcePublishedAt:string; reviewedAt:string; gameVersion:string;
  confidence:number; rationale:string; reviewer:string; moderationStatus:'pending'|'approved'|'rejected'; rulesetVersion:string;
}
export interface RatingKnowledge {revision:string; records:CommunityRating[]; researchNotes:string[]}
export interface RatingSummary {
  effectId:string; archetypeId:string; status:'available'|'missing'|'unreviewed'|'stale'|'low-confidence'|'conflict'; tier:Tier|null; score:number|null; confidence:number; ratingIds:string[]; sourceIds:string[]; explanations:string[];
}
export interface RatingContext {gameVersion:string|null; evaluatedAt:string; rulesetVersion:string; maxAgeDays:number; minConfidence:number; scoreConflictDelta:number; allowedMethodologies:string[]}
export function validateRatings(v:unknown,effects:Legendary[],archetypeIds:ReadonlySet<string>,sources:Source[]):string[]{
 if(!isObject(v)||!nonempty(v.revision)||!Array.isArray(v.records)||!uniqueStrings(v.researchNotes))return ['Invalid community ratings dataset'];
 const out:string[]=[];const ids=new Set<string>();const effectMap=new Map(effects.map(e=>[e.id,e]));const sourceMap=new Map(sources.map(s=>[s.id,s]));
 const tiers:Tier[]=['S','A','B','C','D'];
 for(const r of v.records){if(!isObject(r)||!nonempty(r.id)){out.push('Invalid rating');continue;}if(ids.has(r.id))out.push('Duplicate rating ID: '+r.id);ids.add(r.id);
  const e=typeof r.effectId==='string'?effectMap.get(r.effectId):undefined;const s=typeof r.sourceId==='string'?sourceMap.get(r.sourceId):undefined;
  if(!e||!inList(r.category,legendaryCategories)||!e.categories.includes(r.category)||!nonempty(r.archetypeId)||(!archetypeIds.has(r.archetypeId)&&r.archetypeId!=='custom')||!inList(r.tier,tiers)||!s||s.type!=='community'||!isDate(r.sourcePublishedAt)||!isDate(r.reviewedAt)||r.reviewedAt<r.sourcePublishedAt||!nonempty(r.gameVersion)||!unitNumber(r.confidence)||!nonempty(r.rationale)||!nonempty(r.reviewer)||!inList(r.moderationStatus,['pending','approved','rejected'])||!nonempty(r.rulesetVersion))out.push('Invalid rating scope or provenance: '+r.id);
  if(r.score!==null&&(!scoreNumber(r.score)||!isObject(r.methodology)||!nonempty(r.methodology.id)||!nonempty(r.methodology.description)||r.methodology.scale!=='0-100'||typeof r.methodology.referenceUrl!=='string'||!/^https:\/\//.test(r.methodology.referenceUrl)))out.push('Numeric rating needs documented methodology: '+r.id);
  if(r.score===null&&r.methodology!==null)out.push('Unexpected numeric methodology without score: '+r.id);
  if(r.moderationStatus==='approved'&&s&&s.review.reuse!=='licensed'&&s.review.reuse!=='facts-and-links-only')out.push('Approved rating has unresolved reuse rights: '+r.id);
 }
 return out;
}
/** Source-specific tiers are never converted to invented numeric scores. */
export function summarizeRatings(records:readonly CommunityRating[],effectId:string,category:EquipmentCategory,archetypeId:string,context:RatingContext):RatingSummary{
 const matching=records.filter(r=>r.effectId===effectId&&r.category===category&&r.archetypeId===archetypeId).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 const summary:RatingSummary={effectId,archetypeId,status:'missing',tier:null,score:null,confidence:0,ratingIds:matching.map(r=>r.id),sourceIds:[...new Set(matching.map(r=>r.sourceId))].sort(),explanations:[]};
 if(!matching.length){summary.explanations.push('No scoped community rating.');return summary;}
 const approved=matching.filter(r=>r.moderationStatus==='approved');if(!approved.length){summary.status='unreviewed';summary.explanations.push('No approved rating.');return summary;}
 const now=Date.parse(context.evaluatedAt.slice(0,10));const fresh=approved.filter(r=>{const age=now-Date.parse(r.sourcePublishedAt);const reviewAge=now-Date.parse(r.reviewedAt);return r.gameVersion===context.gameVersion&&r.rulesetVersion===context.rulesetVersion&&age>=0&&reviewAge>=0&&age<=context.maxAgeDays*86400000&&reviewAge<=context.maxAgeDays*86400000;});
 if(!fresh.length){summary.status='stale';summary.explanations.push('Approved ratings are stale, future-dated, or for another game/ruleset version.');return summary;}
 const high=fresh.filter(r=>r.confidence>=context.minConfidence);
 if(high.length!==fresh.length){summary.status='low-confidence';summary.explanations.push('One or more current approved ratings lack sufficient confidence.');return summary;}
 if(new Set(high.map(r=>r.tier)).size!==1){summary.status='conflict';summary.explanations.push('Current scoped sources disagree on tier.');return summary;}
 const numeric=high.filter(r=>r.score!==null&&r.methodology&&context.allowedMethodologies.includes(r.methodology.id));
 const methods=new Set(numeric.map(r=>r.methodology?.id));const values=numeric.map(r=>r.score as number);
 if(values.length>1&&methods.size===1&&Math.max(...values)-Math.min(...values)>context.scoreConflictDelta){summary.status='conflict';summary.explanations.push('Comparable numeric ratings materially disagree.');return summary;}
 summary.status='available';summary.tier=high[0].tier;summary.confidence=Math.min(...high.map(r=>r.confidence));
 if(numeric.length===high.length&&methods.size===1&&values.length){summary.score=values.reduce((a,b)=>a+b,0)/values.length;summary.explanations.push('Mean of approved numeric scores on the same documented 0–100 methodology.');}
 else summary.explanations.push('Tier only; no common approved numeric methodology.');
 summary.explanations.push(...high.map(r=>`${r.id}: ${r.rationale}`));return summary;
}
