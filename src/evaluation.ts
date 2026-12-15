import {resolveConfiguration} from './configuration.js';
import type {Configuration,IntelligenceV2} from './intelligence-types.js';
import {foundationIntelligence} from './intelligence.js';
import {weaponUnknowns,createReviewedReferenceEvaluator,type ReferencePlan} from './weapon-evaluation.js';
import {validateKnowledgeBundle,type KnowledgeBundle} from './knowledge-claims.js';
import type {Item} from './importer.js';
import type {Equipment,Legendary,Source,CatalogMetadata,VerificationStamp} from './knowledge.js';
import {validateKnowledge,validateMetadata,freshness,isTimestamp,uniqueStrings,isObject,unitNumber,normalize,nonempty} from './knowledge.js';
import type {CompatibilityKnowledge,CompatibilityFinding} from './compatibility.js';
import {checkCompatibility,validateCompatibility} from './compatibility.js';
import type {ArchetypeKnowledge,SynergyKnowledge,BuildProfile,BuildObservation} from './builds.js';
import {validateArchetypes,validateProfiles,validateSynergies,preferenceFit,observeSynergies} from './builds.js';
import type {RatingKnowledge,RatingSummary} from './ratings.js';
import {validateRatings,summarizeRatings} from './ratings.js';
import type {AssessmentKnowledge,DimensionScore,AssessedDimension} from './assessments.js';
import {validateAssessments,scoreAssessment,unknownScore} from './assessments.js';
import type {EvaluationRuleset} from './rules.js';
import {validateRuleset} from './rules.js';
import {recommend,type Recommendation} from './recommendations.js';
export interface ReviewedWeaponInput {bundle:KnowledgeBundle;plan:ReferencePlan;asOf:string}
export interface EvaluationKnowledge {reviewedWeapons?:ReviewedWeaponInput;catalog:Equipment[]; legendary:Legendary[]; sources:Source[]; metadata:CatalogMetadata; compatibility:CompatibilityKnowledge; archetypes:ArchetypeKnowledge; synergies:SynergyKnowledge; ratings:RatingKnowledge; assessments:AssessmentKnowledge}
export interface EvaluationContext {evaluatedAt:string; gameVersion:string|null; importGameVersion:string|null; platform?:'PC'|'Xbox'|'PlayStation'}
export interface UserPreferences {protectedItemIds:string[]; desiredItemIds:string[]; desiredSetFamilies:string[]; collectionGoalsKnown:boolean}
export const defaultUserPreferences:UserPreferences={protectedItemIds:[],desiredItemIds:[],desiredSetFamilies:[],collectionGoalsKnown:false};
export interface KnowledgeObservation {recordId:string; domain:'equipment'|'effect'; identity:VerificationStamp; mechanics:VerificationStamp; identityFreshness:string; mechanicsFreshness:string}
export interface ItemEvaluation {
 intelligence?:IntelligenceV2;
 resolvedConfiguration?:Configuration;
 itemId:string; rulesetVersion:string; catalogRevision:string; mechanicsRevision:string; versions:Record<string,string>; evaluatedAt:string; context:EvaluationContext;
 combat:DimensionScore; buildCompatibility:Record<string,DimensionScore>; trade:DimensionScore; collectibility:DimensionScore; utility:DimensionScore; setContribution:DimensionScore;
 recommendation:Recommendation; recommendationReasons:string[]; recommendationRuleId:string; warnings:string[]; confidence:number; scrapBlockers:string[];
 sourceEvidence:Source[]; knowledgeObservations:KnowledgeObservation[]; compatibility:CompatibilityFinding[];
 equipmentObservation:{id:string; name:string; category:string; tags:string[]; family:string|null; slot:string|null; unique:boolean; restrictions:string[]|null; specialMechanics:string[]; setBonus:string|null}|null;
 equipmentMatch:{status:string; canonicalId:string|null; confidence:number; method:string|null; candidates:string[]}; effectObservations:{slot:number; description:string; effectId:string|null; name:string|null; matchStatus:string; mechanics:string|null; parameters:Legendary['parameters']; restrictions:string[]|null; confidence:number; warnings:string[]}[];
 buildObservations:Record<string,BuildObservation[]>; communityRatings:Record<string,RatingSummary[]>; assessmentIssues:Record<string,string|null>;
 profileSnapshots:BuildProfile[]; preferenceSnapshot:UserPreferences; reviewReasons:string[]; protectionReasons:string[];
}
export function validateEvaluationKnowledge(k:EvaluationKnowledge,r:EvaluationRuleset):string[]{
 const errors=[...validateKnowledge(k.catalog,k.legendary,k.sources),...validateRuleset(r)];if(errors.length)return errors;
 const sourceIds=new Set(k.sources.map(s=>s.id)),effectIds=new Set(k.legendary.map(e=>e.id));
 errors.push(...validateMetadata(k.metadata,sourceIds),...validateCompatibility(k.compatibility,k.catalog,k.legendary,sourceIds),...validateArchetypes(k.archetypes,effectIds),...validateSynergies(k.synergies,effectIds,sourceIds));
 if(errors.length)return errors;
 errors.push(...validateRatings(k.ratings,k.legendary,new Set(k.archetypes.records.map(a=>a.id)),k.sources),...validateAssessments(k.assessments,k.catalog,k.legendary,sourceIds));
 for(const [key,actual] of Object.entries({catalogRevision:k.metadata.catalogVersion,mechanicsRevision:k.metadata.mechanicsRevision,compatibilityRevision:k.compatibility.revision,archetypeRevision:k.archetypes.revision,synergyRevision:k.synergies.revision,ratingsRevision:k.ratings.revision,assessmentRevision:k.assessments.revision}))if(r[key as keyof EvaluationRuleset]!==actual)errors.push('Ruleset revision mismatch: '+key);
 if(k.reviewedWeapons){try{validateKnowledgeBundle(k.reviewedWeapons.bundle,{equipment:k.catalog,effects:k.legendary});if(!isTimestamp(k.reviewedWeapons.asOf))throw Error('Invalid reviewed weapon clock');}catch(e){errors.push('Invalid reviewed weapon knowledge: '+(e instanceof Error?e.message:'invalid'));}}
 return errors;
}
const validPrefs=(p:unknown):p is UserPreferences=>isObject(p)&&uniqueStrings(p.protectedItemIds)&&uniqueStrings(p.desiredItemIds)&&uniqueStrings(p.desiredSetFamilies)&&typeof p.collectionGoalsKnown==='boolean';
const validContext=(c:EvaluationContext)=>isObject(c)&&isTimestamp(c.evaluatedAt)&&[c.gameVersion,c.importGameVersion].every(v=>v===null||(typeof v==='string'&&v.trim().length>0));
const matchConfidence=(m:Item['match'])=>m?.status==='matched'&&unitNumber(m.confidence)?m.confidence:0;
/** Clones validated versioned knowledge once; no network, clock, database, AI or mutation of inputs. */
export function createEvaluationEngine(knowledge:EvaluationKnowledge,rules:EvaluationRuleset){
 const errors=validateEvaluationKnowledge(knowledge,rules);if(errors.length)throw Error('Invalid evaluation data: '+errors.join('; '));
 const k=structuredClone(knowledge),r=structuredClone(rules);const itemMap=new Map(k.catalog.map(i=>[i.id,i])),effectMap=new Map(k.legendary.map(e=>[e.id,e]));
 // Optional explicitly selected reviewed bundle; current checked-in production path remains disabled.
 // Snapshot input hashing includes this entire optional knowledge object.
 const reviewed=k.reviewedWeapons?createReviewedReferenceEvaluator(k.reviewedWeapons.bundle,{equipment:k.catalog,effects:k.legendary},k.reviewedWeapons.asOf,k.reviewedWeapons.plan):null;
 const versions={catalog:r.catalogRevision,mechanics:r.mechanicsRevision,compatibility:r.compatibilityRevision,archetypes:r.archetypeRevision,synergies:r.synergyRevision,ratings:r.ratingsRevision,assessments:r.assessmentRevision,ruleset:r.version};
 return {evaluateItem(item:Item,profiles:BuildProfile[],prefs:UserPreferences,context:EvaluationContext):ItemEvaluation{
  if(!validContext(context)||!validPrefs(prefs))throw Error('Invalid evaluation context or preferences');
  if(validateProfiles(profiles,k.archetypes,new Set(effectMap.keys())).length)throw Error('Invalid build profiles');
  const active=profiles.filter(p=>p.active&&(p.characterId===null||p.characterId===item.character));
  const observations:KnowledgeObservation[]=[],warnings:string[]=[],review:string[]=[],protection:string[]=[],evidence=new Set<string>();
  const flag=(name:string)=>item.flags[name];const riskFlags=['favorite','isTransferLocked','isQuestItem','isSharedQuestItem','hasUniqueEffect','isPremium','isSetItem','isSetBonusActive','isOffered','isTradable','scrapAllowed','isLegendary'];
  const flagsKnown=riskFlags.every(f=>typeof flag(f)==='boolean');
  for(const f of riskFlags.slice(0,4))if(flag(f)===true)protection.push('Hard protection: '+f);
  if(item.recommendation==='PROTECTED')protection.push('Importer hard protection');
  if(prefs.protectedItemIds.includes(item.id))protection.push('Player explicitly protected item');
  const knownItem=item.catalogId?itemMap.get(item.catalogId):undefined;
  const identityResolved=!!knownItem&&item.match?.status==='matched'&&item.match.canonicalId===knownItem.id&&knownItem.category===item.category&&item.match.candidates.length===1&&item.match.candidates[0]===knownItem.id;
  const equipment=identityResolved?knownItem:undefined;
  if(item.match?.warnings)warnings.push(...item.match.warnings);
  const noteRecord=(v:Equipment|Legendary,domain:KnowledgeObservation['domain'])=>{const identityFreshness=freshness(v.identityVerification,context.gameVersion,context.evaluatedAt,r.knowledgeMaxAgeDays);const mechanicsFreshness=freshness(v.mechanicsVerification,context.gameVersion,context.evaluatedAt,r.knowledgeMaxAgeDays);for(const id of v.sourceIds)evidence.add(id);for(const id of [...v.identityVerification.sourceIds,...v.mechanicsVerification.sourceIds])evidence.add(id);observations.push({recordId:v.id,domain,identity:v.identityVerification,mechanics:v.mechanicsVerification,identityFreshness,mechanicsFreshness});return identityFreshness==='current'&&mechanicsFreshness==='current';};
  let currentKnowledge=!!equipment&&noteRecord(equipment,'equipment');
  const effectRecords:(Legendary|undefined)[]=item.effects.map(e=>{const v=e.canonicalId?effectMap.get(e.canonicalId):undefined;return v&&e.match?.status==='matched'&&e.match.canonicalId===v.id&&e.match.candidates.length===1&&e.match.candidates[0]===v.id?v:undefined;});
  let historical=false;const effectObservations=item.effects.map((e,i)=>{const v=effectRecords[i];const w=e.match?.warnings??[];warnings.push(...w);if(v){if(!noteRecord(v,'effect'))currentKnowledge=false;if(v.historicalPatterns.some(p=>new RegExp(p,'i').test(normalize(e.description))))historical=true;}return {slot:e.slot,description:e.description,effectId:v?.id??null,name:v?.name??null,matchStatus:e.match?.status??'unmatched',mechanics:v?.mechanics??null,parameters:v?.parameters??null,restrictions:v?.restrictions??null,confidence:matchConfidence(e.match),warnings:w};});
  const effectsResolved=item.stars!==null&&Number.isInteger(item.stars)&&item.stars>=0&&item.stars<=4&&item.effects.length===item.stars&&item.effects.every((e,i)=>e.slot===i+1&&!!effectRecords[i])&&new Set(item.effects.map(e=>e.canonicalId)).size===item.effects.length&&flag('isLegendary')===(item.stars>0);
  const compatible=item.effects.map((e,i)=>checkCompatibility(equipment,effectRecords[i],e.slot,k.compatibility.rules,{gameVersion:context.gameVersion,evaluatedAt:context.evaluatedAt,maxAgeDays:r.knowledgeMaxAgeDays}));
  const compatibilityResolved=effectsResolved&&compatible.every(c=>c.status==='compatible'&&!c.conflict);for(const c of compatible)for(const id of c.sourceIds)evidence.add(id);
  if(!context.gameVersion||context.gameVersion!==k.metadata.gameVersion||context.importGameVersion!==context.gameVersion||(k.metadata.gameVersionReleasedAt!==null&&context.evaluatedAt.slice(0,10)<k.metadata.gameVersionReleasedAt)){currentKnowledge=false;review.push('Import game patch unknown or differs from the catalog target');}
  if(k.metadata.gameVersionSourceId)evidence.add(k.metadata.gameVersionSourceId);
  if(historical){currentKnowledge=false;review.push('Historical legendary description requires review');}
  if(item.issues.length||!Number.isSafeInteger(item.quantity)||item.quantity!<1||!nonempty(item.originalName))review.push('Inventory record has validation issues');
  if(!active.length)warnings.push('No active build profiles for this character');
  const namedOrUnique=equipment?.unique===true||flag('hasUniqueEffect')===true;
  const specialMechanicsResolved=!!equipment&&equipment.restrictions!==null&&equipment.restrictions.length===0&&equipment.specialMechanics.length===0&&effectRecords.every(e=>!!e&&e.status==='active'&&e.restrictions!==null&&e.restrictions.length===0);
  const desiredCollection=!!equipment&&(prefs.desiredItemIds.includes(equipment.id)||(equipment.family!==null&&prefs.desiredSetFamilies.includes(equipment.family)));
  const otherRisk=flag('isPremium')!==false||flag('isOffered')!==false||flag('isSetBonusActive')!==false||flag('isSetItem')!==false&&!prefs.collectionGoalsKnown||(item.vendor!==null&&(item.vendor.isVendedOnOtherMachine===true||item.vendor.isUsedOnOtherCampMachine===true||item.vendor.readOnly===true||(typeof item.vendor.price==='number'&&item.vendor.price>0)||(typeof item.vendor.machineType==='number'&&item.vendor.machineType!==0)))||item.stats.equipState!==0;
  const confidence=currentKnowledge&&identityResolved&&effectsResolved&&compatibilityResolved&&flagsKnown&&specialMechanicsResolved&&item.issues.length===0?Math.min(matchConfidence(item.match),...item.effects.map(e=>matchConfidence(e.match)),...compatible.map(c=>c.confidence)):0;
  const complete=confidence>=r.minConfidence;
  const effects=effectRecords.filter((e):e is Legendary=>!!e),effectIds=effects.map(e=>e.id);
  const assessmentIssues:Record<string,string|null>={};const assess=(dimension:AssessedDimension)=>{const a=scoreAssessment(k.assessments.records,dimension,equipment?.id??null,effectIds,complete,{gameVersion:context.gameVersion,evaluatedAt:context.evaluatedAt,maxAgeDays:r.knowledgeMaxAgeDays,minConfidence:r.minConfidence,allowedMethodologies:r.allowedAssessmentMethodologies,conflictDelta:r.assessmentConflictDelta,rulesetVersion:r.version,itemLevel:item.stats.itemLevel??null,configuration:item.match?.configuration??null,configurationKnown:!!equipment&&(Object.keys(equipment.configurations).length===0||!!item.match?.configuration)});assessmentIssues[dimension]=a.issue;if(a.conflict||a.issue==='stale'||a.issue==='low-confidence')review.push('Assessment '+dimension+': '+a.issue);for(const id of a.score.sourceIds)evidence.add(id);return {...a.score,confidence:Math.min(a.score.confidence,confidence)};};
  const combat=assess('combat'),collectibility=assess('collectibility'),utility=assess('utility');let trade=assess('trade');if(flag('isTradable')!==true)trade=unknownScore('Export does not establish trade eligibility.',trade.sourceIds,trade.ruleIds);
  const buildCompatibility:Record<string,DimensionScore>=Object.create(null),buildObservations:Record<string,BuildObservation[]>=Object.create(null),communityRatings:Record<string,RatingSummary[]>=Object.create(null);
  for(const p of active){const fit=preferenceFit(p,equipment,effectIds,effectsResolved,item.match?.configuration,complete);const sy=observeSynergies(p,effects,k.synergies.rules,context.gameVersion,context.evaluatedAt,r.knowledgeMaxAgeDays);const obs=[...fit.observations,...sy];buildObservations[p.id]=obs;const sourceIds=[...new Set(obs.flatMap(o=>o.sourceIds))].sort();for(const id of sourceIds)evidence.add(id);const ruleIds=[...new Set(obs.map(o=>o.ruleId))].sort();buildCompatibility[p.id]={value:fit.value,confidence:fit.value===null?0:Math.min(fit.confidence,confidence),explanation:[...(obs.length?obs.map(o=>o.explanation):['No explicit measurable preferences.']), 'Preference fit only; health, VATS, stealth and mechanical performance are not quantified.'],sourceIds,ruleIds,evidenceIds:[]};
   const rs=equipment?effects.map(e=>summarizeRatings(k.ratings.records,e.id,equipment.category,p.archetypeId,{gameVersion:context.gameVersion,evaluatedAt:context.evaluatedAt,rulesetVersion:r.version,maxAgeDays:r.ratingMaxAgeDays,minConfidence:r.minConfidence,scoreConflictDelta:r.ratingConflictDelta,allowedMethodologies:r.allowedRatingMethodologies})):[];communityRatings[p.id]=rs;for(const x of rs){for(const id of x.sourceIds)evidence.add(id);if(['conflict','stale','low-confidence'].includes(x.status))review.push('Community rating '+x.effectId+': '+x.status);}
  }
  const setContribution:DimensionScore=complete&&prefs.collectionGoalsKnown?{value:desiredCollection?100:0,confidence,explanation:['Explicit collection goal membership only; no mechanical set activation inferred.'],sourceIds:equipment?.sourceIds??[],ruleIds:['collection.explicit-goal'],evidenceIds:[]}:unknownScore('Collection goals or verified equipment identity incomplete; set contribution unknown.',equipment?.sourceIds??[],['collection.explicit-goal']);
  if(namedOrUnique)warnings.push('Named or unique equipment: preservation safeguards apply');
  if(desiredCollection)warnings.push('Candidate contributes to an explicitly desired collection');
  const safety={protectionReasons:protection,identityResolved,effectsResolved,compatibilityResolved,currentKnowledge,flagsKnown,namedOrUnique,specialMechanicsResolved,desiredCollection,collectionGoalsKnown:prefs.collectionGoalsKnown,scrapAllowed:flag('scrapAllowed')===true,tradable:flag('isTradable')===true,otherRisk,confidence,reviewReasons:review};
  const policy=recommend({safety,combat,trade,collectibility,utility,setContribution,builds:Object.values(buildCompatibility)},r);
  warnings.push('Advisory only. Real-inventory scrap recommendations disabled. Scrapping does not guarantee mod learning or rewards.');
  const legacy:ItemEvaluation={itemId:item.id,rulesetVersion:r.version,catalogRevision:r.catalogRevision,mechanicsRevision:r.mechanicsRevision,versions,evaluatedAt:context.evaluatedAt,context,combat,buildCompatibility,trade,collectibility,utility,setContribution,recommendation:policy.recommendation,recommendationReasons:policy.reasons,recommendationRuleId:policy.ruleId,warnings:[...new Set(warnings)],confidence,scrapBlockers:policy.scrapBlockers,sourceEvidence:k.sources.filter(s=>evidence.has(s.id)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),knowledgeObservations:observations,compatibility:compatible,equipmentObservation:equipment?{id:equipment.id,name:equipment.name,category:equipment.category,tags:equipment.tags,family:equipment.family,slot:equipment.slot,unique:equipment.unique,restrictions:equipment.restrictions,specialMechanics:equipment.specialMechanics,setBonus:equipment.setBonus}:null,equipmentMatch:{status:item.match?.status??'unmatched',canonicalId:equipment?.id??null,confidence:matchConfidence(item.match),method:item.match?.method??null,candidates:item.match?.candidates??[]},effectObservations,buildObservations,communityRatings,assessmentIssues,profileSnapshots:active,preferenceSnapshot:prefs,reviewReasons:[...new Set(review)],protectionReasons:protection};
  const resolvedConfiguration=resolveConfiguration(item);
  let intelligence=weaponUnknowns(item,foundationIntelligence(item,legacy,resolvedConfiguration),resolvedConfiguration);
  if(item.category==='weapon'&&reviewed&&k.reviewedWeapons?.asOf===context.evaluatedAt){
   const grade=reviewed.evaluateOwned(resolvedConfiguration,context.gameVersion);
   // Never replace the detailed unknown with a less informative failed attempt.
   // Only an actual reviewed result or supported interval is projected; policy is unchanged.
   if(grade.grade!==null||grade.scoreRange!==null)intelligence={...intelligence,configuration:grade};
  }
  return structuredClone({...legacy,resolvedConfiguration,intelligence});
 }};
}
