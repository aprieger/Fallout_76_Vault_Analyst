/** Explicitly synthetic multi-context/reference analysis; never used by inventory, CLI or GUI recommendation paths. */
import type {CatalogRegistry,KnowledgeBundle,ReferenceConfiguration} from './knowledge-claims.js';
import type {GradeAssessment,IntelligenceV2,UpgradeFinding} from './intelligence-types.js';
import {createSyntheticReferenceEvaluator,type ReferencePlan} from './weapon-evaluation.js';
import {canonicalJson} from './snapshot-evaluation.js';
import {unknownGrade} from './scoring.js';
import {assertSafeJson,id,requireValid} from './foundation-validation.js';
export interface SyntheticContextRequest {id:string;plan:ReferencePlan;referenceId:string}
export interface SyntheticWeaponRequest {
 configuration:SyntheticContextRequest;
 baseReferenceId:string|null;
 builds:SyntheticContextRequest[];
 scenarios:SyntheticContextRequest[];
 neutralReferences:{slot:1|2|3|4;referenceId:string}[];
 upgrades:{slot:1|2|3|4;referenceId:string}[];
}
export interface SyntheticWeaponAnalysis {
 synthetic:true;
 basePotential:GradeAssessment;
 configuration:GradeAssessment;
 builds:Record<string,GradeAssessment>;
 scenarios:Record<string,GradeAssessment>;
 effectContributions:IntelligenceV2['effectContributions'];
 upgrades:UpgradeFinding[];
}
const slotValid=(n:number)=>[1,2,3,4].includes(n);
const sameWeapon=(a:ReferenceConfiguration,b:ReferenceConfiguration)=>a.equipmentId===b.equipmentId&&a.level===b.level&&a.variantId===b.variantId;
const sameRoll=(a:ReferenceConfiguration,b:ReferenceConfiguration)=>sameWeapon(a,b)&&canonicalJson([a.effects,a.installedModIds,a.intrinsicMechanicIds])===canonicalJson([b.effects,b.installedModIds,b.intrinsicMechanicIds]);
export function analyzeSyntheticWeapon(bundle:KnowledgeBundle,registry:CatalogRegistry,asOf:string,request:SyntheticWeaponRequest):SyntheticWeaponAnalysis {
 assertSafeJson(request);
 requireValid(request.builds.length<=32&&request.scenarios.length<=32&&request.neutralReferences.length<=4&&request.upgrades.length<=64,'Too many contexts or projections');
 const contexts=[request.configuration,...request.builds,...request.scenarios];
 requireValid(contexts.every(c=>id(c.id)&&id(c.referenceId))&&new Set(contexts.map(c=>c.id)).size===contexts.length,'Invalid or duplicate context identity');
 requireValid(request.neutralReferences.every(x=>slotValid(x.slot)&&id(x.referenceId))&&new Set(request.neutralReferences.map(x=>x.slot)).size===request.neutralReferences.length&&request.upgrades.every(x=>slotValid(x.slot)&&id(x.referenceId))&&new Set(request.upgrades.map(x=>canonicalJson([x.slot,x.referenceId]))).size===request.upgrades.length,'Invalid or duplicate replacement request');
 const ref=(rid:string|null)=>bundle.benchmarks.references.find(r=>r.id===rid);
 const currentRef=ref(request.configuration.referenceId);
 const create=(c:SyntheticContextRequest)=>createSyntheticReferenceEvaluator(bundle,registry,asOf,c.plan);
 const engine=create(request.configuration);
 const missing=(c:SyntheticContextRequest,reason:string)=>unknownGrade(c.plan.scenarioId,c.plan.methodologyId,reason);
 const unknown=(reason:string)=>missing(request.configuration,reason);
 const configuration=engine.evaluate(request.configuration.referenceId);
 // Base potential is one explicitly designated legal reference under the same plan, not an inferred attainable maximum.
 const base=ref(request.baseReferenceId);
 const basePotential=base&&currentRef&&sameWeapon(base,currentRef)?engine.evaluate(base.id):unknown('No comparable legal base reference');
 const contextual=(c:SyntheticContextRequest)=>{const evaluator=create(c),r=ref(c.referenceId);return currentRef&&r&&sameRoll(currentRef,r)?evaluator.evaluate(c.referenceId):missing(c,'Context reference does not match the owned/reference configuration');};
 const builds=Object.fromEntries(request.builds.map(c=>[c.id,contextual(c)]));
 const scenarios=Object.fromEntries(request.scenarios.map(c=>[c.id,contextual(c)]));
 const effectContributions:IntelligenceV2['effectContributions']=(currentRef?.effects??[]).map(e=>{
  const n=request.neutralReferences.find(x=>x.slot===e.slot),neutral=n?ref(n.referenceId):undefined;
  // A neutral comparator may not introduce an alternative effect at the same slot.
  const comparison=neutral&&!neutral.effects.some(x=>x.slot===e.slot)?engine.compare(neutral.id,currentRef!.id,e.slot):null;
  const marginal=comparison?.legalEligibility===true?comparison.marginalScoreRange:null;
  const fit=unknown(marginal===null?'Legal neutral counterfactual or complete contextual evidence unavailable':'Marginal interval available; no approved marginal-to-grade calibration');
  return {...e,contextId:request.configuration.id,marginalScoreRange:marginal,fit:{...fit,evidenceIds:comparison?.legalEligibility===true?[...new Set([...comparison.current.evidenceIds,...comparison.projected.evidenceIds])].sort():[],sourceIds:comparison?.legalEligibility===true?[...new Set([...comparison.current.sourceIds,...comparison.projected.sourceIds])].sort():[]},synergyIds:[]};
 });
 const upgrades=request.upgrades.map(x=>engine.compare(request.configuration.referenceId,x.referenceId,x.slot).upgrade);
 return {synthetic:true,basePotential,configuration,builds,scenarios,effectContributions,upgrades};
}
