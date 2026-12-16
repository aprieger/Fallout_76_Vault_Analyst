/** Read-only reviewed grading entry point; no publication or state mutation. */
import {loadRelease} from './release-manifest.mjs';
import {validateRelease} from './knowledge-release.mjs';
import {createReviewedReferenceEvaluator,reviewedReferencePlanBinding} from './dist/weapon-evaluation.js';
import {validateLockedWeapon} from './dist/weapon-optimizer.js';
export function reviewedOptimizedQuery(equipmentId,level,scenarioId,populationReviewId,effectIds,asOf=new Date().toISOString()){
 const release=loadRelease();const {knowledge,bundle}=validateRelease(release);
 const equipment=knowledge.catalog.find(e=>e.id===equipmentId&&e.category==='weapon');
 if(!equipment||equipment.unique||equipment.specialMechanics.length)throw Error('Unknown or unsupported plain canonical weapon identity');
 const lock={equipmentId,level,variantId:null,intrinsicMechanicIds:[],effects:effectIds.map((effectId,i)=>({slot:i+1,effectId}))};validateLockedWeapon(lock);
 if(!lock.effects.every(e=>knowledge.legendary.some(f=>f.id===e.effectId&&f.star===e.slot&&f.categories.includes('weapon'))))throw Error('Unknown or wrong-slot legendary effect');
 const base={status:'reviewed-optimized-query',release:release.manifest.revision,lock,scenarioId,populationReviewId,asOf,certifiedLegalOptimum:null,definitiveGrade:null,installedPerformance:null,installedGrade:null,productionEligible:false};
 const fail=reason=>({...base,reviewedResult:null,blocker:reason});
 if(!bundle||bundle.sources.patch.status!=='confirmed'||!bundle.sources.patch.gameVersion)return fail('Active knowledge patch is not confirmed; no reviewed optimized grade or optimum');
 const scenario=bundle.scenarios.records.find(s=>s.id===scenarioId&&s.status==='verified');
 const bindings=scenario?.assumptions.filter(a=>a.startsWith('reference-plan-v1:'))??[];
 if(bindings.length!==1)return fail('Exact reviewed reference plan unavailable');
 const plan=JSON.parse(bindings[0].slice('reference-plan-v1:'.length));
 if(plan.scenarioId!==scenarioId||reviewedReferencePlanBinding(plan)!==bindings[0])return fail('Reviewed plan binding mismatch');
 const evaluator=createReviewedReferenceEvaluator(bundle,{equipment:knowledge.catalog,effects:knowledge.legendary},asOf,plan);
 const r=evaluator.evaluateOptimized(lock,bundle.sources.patch.gameVersion,populationReviewId);
 return {...base,certifiedLegalOptimum:r.certifiedLegalOptimum,definitiveGrade:r.complete?r.assessment.grade:null,reviewedResult:r,blocker:r.complete?null:r.assessment.reasons.join('; ')};
}
