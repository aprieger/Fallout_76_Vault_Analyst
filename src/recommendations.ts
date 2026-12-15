import type {DimensionScore} from './assessments.js';
import type {EvaluationRuleset} from './rules.js';
export type Recommendation='KEEP'|'TRADE'|'REVIEW'|'SCRAP_CANDIDATE'|'PROTECTED';
export interface SafetyState {
 protectionReasons:string[]; identityResolved:boolean; effectsResolved:boolean; compatibilityResolved:boolean;
 currentKnowledge:boolean; flagsKnown:boolean; namedOrUnique:boolean; specialMechanicsResolved:boolean;
 desiredCollection:boolean; collectionGoalsKnown:boolean; scrapAllowed:boolean; tradable:boolean;
 otherRisk:boolean; confidence:number; reviewReasons:string[];
}
export interface PolicyInput {safety:SafetyState; combat:DimensionScore; builds:DimensionScore[]; trade:DimensionScore; collectibility:DimensionScore; utility:DimensionScore; setContribution:DimensionScore}
export interface PolicyResult {recommendation:Recommendation; reasons:string[]; ruleId:string; scrapBlockers:string[]}
const known=(d:DimensionScore,r:EvaluationRuleset)=>d.value!==null&&Number.isFinite(d.value)&&d.value>=0&&d.value<=100&&Number.isFinite(d.confidence)&&d.confidence>=r.minConfidence&&d.confidence<=1;
function classify(i:PolicyInput,r:EvaluationRuleset,synthetic:boolean):PolicyResult{
 const s=i.safety;const review=[...s.reviewReasons];const blockers:string[]=[];const add=(test:boolean,reason:string,alsoReview=false)=>{if(test){blockers.push(reason);if(alsoReview)review.push(reason);}};
 add(s.protectionReasons.length>0,'Explicit or hard protection');
 add(!s.identityResolved,'Identity unresolved',true);add(!s.effectsResolved,'Legendary effects unresolved',true);add(!s.compatibilityResolved,'Compatibility unresolved or incompatible',true);
 add(!s.currentKnowledge,'Current complete mechanics/identity not verified',true);add(!s.flagsKnown,'Safety flags unknown',true);
 add(s.namedOrUnique,'Named or unique item');add(!s.specialMechanicsResolved,'Special mechanics or restrictions unresolved',true);
 add(s.desiredCollection,'Desired collection or set contribution');add(!s.collectionGoalsKnown,'Collection goals incomplete');
 add(!s.scrapAllowed,'Scrap eligibility not established');add(s.otherRisk,'Additional inventory risk',true);
 add(!Number.isFinite(s.confidence)||s.confidence<r.minConfidence||s.confidence>1,'Confidence below minimum',true);
 add(!known(i.trade,r),'Trade value unknown or low confidence');add(i.trade.value!==null&&i.trade.value>=r.preserveTradeThreshold,'Potential trade value');
 add(!known(i.collectibility,r),'Collectible value unknown or low confidence');add(i.collectibility.value!==null&&i.collectibility.value>=r.preserveCollectibilityThreshold,'Potential collectible value');
 const dims=[i.combat,...i.builds,i.trade,i.collectibility,i.utility,i.setContribution];
 add(!i.builds.length,'No selected build evidence');add(dims.some(d=>!known(d,r)),'One or more dimension scores unknown');
 add(dims.some(d=>d.value!==null&&d.value>r.scrapMaxScore),'One or more dimensions above scrap ceiling');
 add(review.length>0,'Manual review required');
 const syntheticEnabled=synthetic&&r.syntheticScrapEnabled&&r.version.startsWith('synthetic-')&&r.productionScrapEnabled===false;
 add(!syntheticEnabled,'Real-inventory scrap recommendations disabled');
 const result=(recommendation:Recommendation,ruleId:string,reasons:string[]):PolicyResult=>({recommendation,ruleId,reasons:[...new Set(reasons)],scrapBlockers:[...new Set(blockers)]});
 if(s.protectionReasons.length)return result('PROTECTED','policy.protection',s.protectionReasons);
 if(review.length)return result('REVIEW','policy.uncertainty',review);
 if(s.desiredCollection||[i.combat,...i.builds,i.collectibility,i.utility,i.setContribution].some(d=>known(d,r)&&d.value!>=r.keepThreshold))return result('KEEP','policy.verified-usefulness',['Verified dimension or explicit collection goal meets preservation policy.']);
 if(s.tradable&&known(i.trade,r)&&i.trade.value!>=r.tradeThreshold)return result('TRADE','policy.verified-trade',['Reviewed trade desirability meets threshold; not a guaranteed price.']);
 if(!blockers.length)return result('SCRAP_CANDIDATE','policy.synthetic-only',['Synthetic test only: all known dimensions low and all safety gates passed.']);
 return result('REVIEW','policy.manual-review',['No sufficient positive evidence for KEEP or TRADE; absence of evidence is not evidence of low value.']);
}
/** Production evaluation can never emit a scrap candidate, regardless of caller flags. */
export const recommend=(i:PolicyInput,r:EvaluationRuleset):PolicyResult=>classify(i,r,false);
/** Policy test harness only. Never call on real inventory. */
export const evaluateSyntheticPolicy=(i:PolicyInput,r:EvaluationRuleset):PolicyResult=>classify(i,r,true);
