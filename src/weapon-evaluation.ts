/** Phase 7.3 partial: exact reviewed reference path; never certifies an imported configuration from display stats. */
import type {Item} from './importer.js';
import type {Configuration,GradeAssessment,IntelligenceV2,ScoreRange,UpgradeFinding,Unit} from './intelligence-types.js';
import type {CatalogRegistry,KnowledgeBundle,ReferenceConfiguration} from './knowledge-claims.js';
import {projectClaims,resolveScopedCompatibility,selectReviewedBenchmark,selectReviewedMechanicalModel,roleIds} from './knowledge-claims.js';
import {applyModifiers,evaluateCondition,type Context} from './mechanics.js';
import {scoreCriteria,normalizeMetric,unknownGrade,type Criterion} from './scoring.js';
import {canonicalJson} from './snapshot-evaluation.js';
import {assertSafeJson,ordered,requireValid,id,finite} from './foundation-validation.js';
import {differenceBounds,candidateCycleDps,cycleStatBindings,cycleRoles,type WeaponCycle} from './weapon-models.js';
import {resolveConfiguration} from './configuration.js';
import {matchesReviewedNativeReference,reviewedNativeReferenceMaster} from './native-default-references.js';
import {lockedWeaponKey,optimizedPopulationBinding,type LockedWeapon} from './weapon-optimizer.js';
export const WEAPON_METHOD='weapon-7.3-unrated';
/** Real inventory path is fail-closed until structured scenario/criterion approval and export configuration resolution exist. */
export function weaponUnknowns(item:Item,base:IntelligenceV2,config:Configuration):IntelligenceV2 {
 if(item.category!=='weapon')return base;
 const missing=['reviewed_current_weapon_model','approved_role_benchmark','approved_criterion_graph'];
 const unknown=(context:string,extra:string[]=[])=>({...unknownGrade(context,WEAPON_METHOD,'Weapon evidence gate not satisfied'),missingKnowledge:ordered([...missing,...extra])});
 return {...base,basePotential:unknown('base',['legal_reference_configuration']),configuration:unknown('configuration',config.unresolved),builds:Object.fromEntries(Object.keys(base.builds).map(id=>[id,unknown(id,[...config.unresolved,'reviewed_build_assumptions'])])),effectContributions:config.effects.map(e=>({...e,contextId:'configuration',marginalScoreRange:null,fit:unknown('configuration',['legal_neutral_counterfactual','effect_activation_and_stacking']),synergyIds:[]}))};
}
/** Exact imported configuration equality only. A default template is never a fallback.
 * The caller must obtain config from a trusted configuration resolver, not display-card guesses. */
export function exactOwnedReference(config:Configuration,references:readonly ReferenceConfiguration[]):ReferenceConfiguration|null{
 if(!config.equipmentId||!Number.isSafeInteger(config.level)||config.level!<=0||config.fingerprint===null||!config.fingerprint||config.unresolved.length||config.fireMode===null||config.installedModIds===null||config.intrinsicMechanicIds===null||config.effects.some(e=>e.effectId===null))return null;
 if(new Set(config.effects.map(e=>e.slot)).size!==config.effects.length||new Set(config.effects.map(e=>e.effectId)).size!==config.effects.length)return null;
 const slots=(effects:Configuration['effects'])=>[...effects].sort((a,b)=>a.slot-b.slot);
 const tuple=(r:Pick<Configuration,'equipmentId'|'level'|'variantId'|'installedModIds'|'intrinsicMechanicIds'|'effects'>)=>canonicalJson([r.equipmentId,r.level,r.variantId,r.installedModIds,r.intrinsicMechanicIds,slots(r.effects)]);
 const candidates=references.filter(r=>tuple(r)===tuple(config));
 return candidates.length===1?candidates[0]:null;
}
export interface ReferencePlan {scenarioId:string;roleId:string;methodologyId:string;levelMin:number;levelMax:number;criteria:{metric:string;weight:number;critical:boolean}[];context:Context;cycleModel?:WeaponCycle['kind']}
/** Exact canonical plan binding in a reviewed scenario. Free-text descriptions and
 * caller assertions alone never approve weights, criticality, timing or context. */
export function reviewedReferencePlanBinding(plan:ReferencePlan):string {
 return 'reference-plan-v1:'+canonicalJson(plan);
}
/** Existing fixture entry point stays synthetic-only. */
export function createSyntheticReferenceEvaluator(bundle:KnowledgeBundle,registry:CatalogRegistry,asOf:string,plan:ReferencePlan){
 return createReferenceEvaluator(bundle,registry,asOf,plan,'synthetic');
}
/** Isolated real reference evaluation, not owned-inventory or action eligibility.
 * Requires the existing production-validated knowledge bundle, an exact reviewed
 * scenario plan, fresh claims, exact reviewed native configurations and benchmarks.
 * No switch in the production manifest or weaponUnknowns path is changed. */
export function createReviewedReferenceEvaluator(bundle:KnowledgeBundle,registry:CatalogRegistry,asOf:string,plan:ReferencePlan){
 return createReferenceEvaluator(bundle,registry,asOf,plan,'production');
}
function createReferenceEvaluator(bundle:KnowledgeBundle,registry:CatalogRegistry,asOf:string,plan:ReferencePlan,mode:'synthetic'|'production'){
 assertSafeJson(plan);requireValid(id(plan.scenarioId)&&id(plan.methodologyId)&&roleIds.includes(plan.roleId as typeof roleIds[number])&&!['regular-armor','power-armor'].includes(plan.roleId)&&Number.isSafeInteger(plan.levelMin)&&plan.levelMin>0&&Number.isSafeInteger(plan.levelMax)&&plan.levelMax>=plan.levelMin&&Array.isArray(plan.criteria)&&plan.criteria.length>0&&plan.criteria.length<=32&&new Set(plan.criteria.map(c=>c.metric)).size===plan.criteria.length&&plan.criteria.every(c=>id(c.metric)&&finite(c.weight)&&c.weight>0&&typeof c.critical==='boolean')&&Math.abs(plan.criteria.reduce((n,c)=>n+c.weight,0)-100)<1e-9,'Invalid reference plan');
 // Validate registered context keys even when the chosen model has no conditional rules.
 evaluateCondition({op:'eq',key:'vats',value:true},plan.context);
 requireValid((plan.cycleModel===undefined&&!plan.criteria.some(c=>c.metric==='sustained_dps'))||(plan.cycleModel!==undefined&&Object.hasOwn(cycleStatBindings,plan.cycleModel)&&cycleRoles[plan.cycleModel].includes(plan.roleId)&&plan.criteria.some(c=>c.metric==='sustained_dps')),'Cycle model requires explicit compatible role and sustained metric');
 const b=structuredClone(bundle),r=structuredClone(registry),p=structuredClone(plan),patch=b.sources.patch.gameVersion;
 if(mode==='synthetic')requireValid(b.sources.records.length>0&&b.sources.records.every(s=>s.synthetic),'Synthetic evaluator requires exclusively synthetic sources');
 else requireValid(b.sources.records.length>0&&b.sources.records.every(s=>!s.synthetic),'Reviewed reference evaluator rejects synthetic sources');
 const projection=projectClaims(b,r,asOf,patch,mode);const current=new Map(projection.filter(x=>x.usable).map(x=>[x.id,x.claim]));
 const scenario=b.scenarios.records.find(s=>s.id===p.scenarioId&&s.status==='verified');
 const method=b.claims.methodologies.find(m=>m.id===p.methodologyId&&m.status==='approved');
 const planApproved=mode==='synthetic'||!!(scenario&&method&&scenario.assumptions.filter(a=>a.startsWith('reference-plan-v1:')).length===1&&scenario.assumptions.includes(reviewedReferencePlanBinding(p)));
 const modeLabel=mode==='synthetic'?'Synthetic':'Reviewed theoretical';
 const unknown=(why:string)=>unknownGrade(p.scenarioId,p.methodologyId,why);
 function legality(ref:ReferenceConfiguration):{status:boolean|null;evidenceIds:string[]} {
  const unknownLegal={status:null,evidenceIds:[]};
  if(!planApproved||mode==='production'&&(!patch||!matchesReviewedNativeReference(ref,current.get(ref.legalityClaimId),b.sources.records,patch)))return unknownLegal;
  const e=r.equipment.find(e=>e.id===ref.equipmentId),claim=current.get(ref.legalityClaimId),scope=b.claims.scopes.find(s=>s.id===claim?.scopeId);
  if(!e||e.category!=='weapon'||!claim||!scope||scope.referenceId!==ref.id||scope.equipmentId!==e.id||scope.levelMin!==ref.level||scope.levelMax!==ref.level||scope.variantId!==ref.variantId||(scope.contextId!=='general'&&scope.contextId!==p.scenarioId)||(scope.roleId!==null&&scope.roleId!==p.roleId))return unknownLegal;
  if(ref.level<p.levelMin||ref.level>p.levelMax)return unknownLegal;
  const evidenceIds=[claim.id];
  for(const x of ref.effects){const f=r.effects.find(f=>f.id===x.effectId);const c=resolveScopedCompatibility(b,projection,e,f,x.slot,{level:ref.level,variantId:ref.variantId,contextId:p.scenarioId,referenceId:ref.id,roleId:p.roleId});evidenceIds.push(...c.evidenceIds);if(c.status==='incompatible')return {status:false,evidenceIds:ordered(evidenceIds)};if(c.status!=='compatible')return {status:null,evidenceIds:ordered(evidenceIds)};}
  return {status:true,evidenceIds:ordered(evidenceIds)};
 }
 const legal=(ref:ReferenceConfiguration)=>legality(ref).status;
 const evidenceClosure=(ids:string[]):string[]=>{const visited=new Set<string>();const visit=(id:string)=>{if(visited.has(id))return;visited.add(id);for(const dep of current.get(id)?.dependencyIds??[])visit(dep);};ids.forEach(visit);return ordered([...visited]);};
 function evaluate(referenceId:string,metrics?:Map<string,number>,rawEvidence?:Map<string,string[]>):GradeAssessment {
  if(!planApproved)return unknown('Exact theoretical reference plan is not reviewed');
  const ref=b.benchmarks.references.find(x=>x.id===referenceId);if(!ref)return unknown('Unknown reference');
  if(!scenario||!scenario.evidenceIds.every(x=>current.has(x))||legal(ref)!==true)return unknown('Reference legality or scenario unresolved');
  const scopes=b.claims.scopes.filter(s=>s.referenceId===ref.id&&s.equipmentId===ref.equipmentId&&s.contextId===p.scenarioId&&s.roleId===p.roleId&&s.levelMin===ref.level&&s.levelMax===ref.level&&s.variantId===ref.variantId);
  const models=scopes.map(s=>selectReviewedMechanicalModel(b,r,s.id,p.methodologyId,asOf,patch,mode)).filter(m=>m!==null);
  if(models.length!==1)return unknown('Missing or ambiguous exact reference model');const model=models[0];
  // The reviewed bundle validator has checked matching exact-reference subscopes. Preserve the
  // published claim identities; never relabel them to the model's primary scope.
  const claimScopeIds=ordered([model.scopeId,...model.claims.map(c=>c.scopeId)]);
  if(claimScopeIds.some(x=>!scopes.some(s=>s.id===x)))return unknown('Model claim scope mismatch');
  const subjects=[ref.equipmentId,...ref.effects.map(e=>e.effectId)];
  if(model.rules.some(rule=>!subjects.includes(rule.subjectId)))return unknown('Model has rules outside reference configuration');
  const getStat=(key:string)=>{
   const unit=model.statUnits[key];
   const bases=model.claims.filter(x=>x.subjectId===ref.equipmentId&&x.property===key&&x.unit===unit);
   if(bases.length!==1||!unit)return null;
   const metricRules=model.rules.filter(rule=>rule.targetStat===key);
   // Each installed effect requires explicit handling (including explicit reviewed neutral effects).
   if(ref.effects.some(e=>!metricRules.some(rule=>rule.subjectId===e.effectId)))return null;
   const x=bases[0];const result=applyModifiers({key,value:x.value,unit,origin:'canonical_base',adjustmentState:'unmodified',evidenceIds:[x.id],rawCardIndex:null},model,{gameVersion:patch!,scopeId:model.scopeId,methodologyId:p.methodologyId,asOf,maxAgeDays:b.sources.maxAgeDays,sourceIds:b.sources.records.map(s=>s.id),subjectIds:[...r.equipment.map(e=>e.id),...r.effects.map(e=>e.id)],claimScopeIds},p.context,subjects);
   return result.value===null||result.value<0?null:{value:result.value,unit,evidenceIds:ordered([...result.evidenceIds,...metricRules.flatMap(rule=>[rule.parameterClaimId,...rule.evidenceIds,...(rule.limitClaimId?[rule.limitClaimId]:[])])]),ruleIds:result.ruleIds};
  };
  const criteria:Criterion[]=p.criteria.map(c=>{
   const fail:Criterion={id:c.metric,weight:c.weight,critical:c.critical,applicable:true,range:null,status:'unknown',evidenceIds:[],sourceIds:[],ruleIds:[],assumptions:[]};
   let result:ReturnType<typeof getStat>;
   if(c.metric==='sustained_dps'&&p.cycleModel){
    const cycle:Record<string,unknown>={kind:p.cycleModel};const evidenceIds:string[]=[],ruleIds:string[]=[];
    for(const [field,stat] of Object.entries(cycleStatBindings[p.cycleModel])){const input=getStat(stat);if(input===null)return {...fail,assumptions:['Cycle input unresolved: '+stat]};cycle[field]=input.value;evidenceIds.push(...input.evidenceIds);ruleIds.push(...input.ruleIds);}
    try{result={value:candidateCycleDps(cycle as WeaponCycle),unit:'damage_per_second' as Unit,evidenceIds:ordered(evidenceIds),ruleIds:ordered(ruleIds)};}catch{return {...fail,assumptions:['Invalid candidate cycle timing or physical input']};}
   }else result=getStat(c.metric);
   if(!result)return {...fail,assumptions:['Complete metric or effect handling unresolved: '+c.metric]};
   metrics?.set(c.metric,result.value);
   rawEvidence?.set(c.metric,evidenceClosure([...result.evidenceIds,...legality(ref).evidenceIds,...scenario.evidenceIds]));
   const benchmark=selectReviewedBenchmark(b,r,{category:'weapon',roleId:p.roleId,levelMin:p.levelMin,levelMax:p.levelMax,equipmentSlot:null,scenarioId:p.scenarioId,metric:c.metric,methodologyId:p.methodologyId},asOf,patch,mode);
   if(!benchmark)return {...fail,assumptions:['Exact-context benchmark unavailable']};
   const lower=b.benchmarks.references.find(x=>x.id===benchmark.lowerReferenceId),upper=b.benchmarks.references.find(x=>x.id===benchmark.upperReferenceId);
   if(!lower||!upper||legal(lower)!==true||legal(upper)!==true)return {...fail,assumptions:['Benchmark anchor compatibility or legality unresolved']};
   const score=normalizeMetric(result.value,result.unit,benchmark,{contextId:p.scenarioId,methodologyId:p.methodologyId,gameVersion:patch!});
   const evidenceIds=evidenceClosure([...result.evidenceIds,...benchmark.evidenceIds,...legality(ref).evidenceIds,...legality(lower).evidenceIds,...legality(upper).evidenceIds,...scenario.evidenceIds]);
   return {...fail,status:'verified',range:{minimum:score,maximum:score},evidenceIds,sourceIds:ordered(evidenceIds.flatMap(id=>current.get(id)?.sourceIds??[])),ruleIds:result.ruleIds,assumptions:[...scenario.assumptions,modeLabel+' reference: '+ref.id,modeLabel+' context: '+canonicalJson(p.context),...(c.metric==='sustained_dps'?['Candidate cycle-average timing: '+p.cycleModel]:[])]};
  });
  return scoreCriteria(criteria,{contextId:p.scenarioId,methodologyId:p.methodologyId,boundedGradeApproved:false,configurationComplete:true,benchmarkValidated:criteria.some(c=>c.status==='verified')});
 }
 function compare(fromId:string,toId:string,slot:number):{legalEligibility:boolean|null;current:GradeAssessment;projected:GradeAssessment;marginalScoreRange:ScoreRange|null;upgrade:UpgradeFinding}{
  const from=b.benchmarks.references.find(x=>x.id===fromId),to=b.benchmarks.references.find(x=>x.id===toId);let eligibility:boolean|null=null;
  if(from&&to&&[1,2,3,4].includes(slot)&&fromId!==toId){const signature=(x:ReferenceConfiguration)=>canonicalJson([x.equipmentId,x.level,x.variantId,x.installedModIds,x.intrinsicMechanicIds,x.effects.filter(e=>e.slot!==slot)]);if(signature(from)===signature(to)&&from.effects.find(e=>e.slot===slot)?.effectId!==to.effects.find(e=>e.slot===slot)?.effectId){const a=legal(from),z=legal(to);eligibility=a===false||z===false?false:a===true&&z===true?true:null;}else eligibility=false;}
  const currentGrade=evaluate(fromId),projected=eligibility===true?evaluate(toId):unknown('Illegal or unresolved single-slot counterfactual');
  const a=currentGrade.scoreRange,z=projected.scoreRange;const criticalMissing=(g:GradeAssessment)=>g.reasons.includes('Critical criterion unresolved');const marginalScoreRange=eligibility===true&&!criticalMissing(currentGrade)&&!criticalMissing(projected)?differenceBounds(a,z):null;
  const upgrade:UpgradeFinding={replacementEffectIds:to?.effects.filter(e=>e.slot===slot).map(e=>e.effectId)??[],replacementModIds:[],legalEligibility:eligibility,current:currentGrade,projected,resources:null,tradeRestrictionChange:null,reasons:['Reference legality is not proof of player crafting access or binding consequences',mode==='synthetic'?'Synthetic only':'Reviewed theoretical reference only; not owned configuration or disposal']};
  return {legalEligibility:eligibility,current:currentGrade,projected,marginalScoreRange,upgrade};
 }
 function evaluateOwned(config:Configuration,targetVersion:string|null):GradeAssessment{
  if(targetVersion===null||targetVersion!==patch)return unknown('Owned evaluation patch mismatch');
  const ref=exactOwnedReference(config,b.benchmarks.references);
  if(!ref)return unknown('Exact owned configuration is unresolved or not uniquely reviewed');
  return evaluate(ref.id);
 }
 /** Separate optimized potential; never infer installed ordinary mods. All
  * matching reference candidates must be reviewed as a complete population.
  * The reviewed population assertion is external to the optimizer and must
  * cover all legal configurations (or prove excluded configurations dominated).
  * Raw DPS, not normalized score, selects the winner. */
 function evaluateOptimized(lock:LockedWeapon,targetVersion:string|null,populationReviewId:string){
  const key=lockedWeaponKey(lock);const refs=b.benchmarks.references.filter(ref=>lockedWeaponKey(ref)===key).sort((a,z)=>a.id.localeCompare(z.id));
  const fail=(reason:string)=>({assessment:unknown(reason),bestEvaluatedDps:null as number|null,certifiedLegalOptimum:null as number|null,completeMechanics:false,optimumEvidenceIds:[] as string[],winnerReferenceIds:[] as string[],candidateCount:refs.length,complete:false});
  if(targetVersion===null||targetVersion!==patch||!planApproved)return fail('Optimized evaluation patch or plan unresolved');
  if(p.criteria.length!==1||p.criteria[0].metric!=='sustained_dps'||p.criteria[0].weight!==100||!p.criteria[0].critical||!p.cycleModel)return fail('Optimized potential requires sustained DPS as sole critical metric');
  if(!refs.length)return fail('No exact locked-roll references');
  const review=b.scenarios.records.find(s=>s.id===populationReviewId&&s.id!==p.scenarioId&&s.status==='verified');
  const binding=optimizedPopulationBinding(lock,refs,patch,reviewedReferencePlanBinding(p));
  if(!review||review.assumptions.filter(a=>a.startsWith('optimized-population-v1:')).length!==1||!review.assumptions.includes(binding)||!review.evidenceIds.every(x=>current.has(x)))return fail('Complete legal optimization population not reviewed');
  const completeness=review.evidenceIds.map(id=>current.get(id)!).filter(c=>c.property==='optimization_population_complete'&&c.value===true&&c.rationale===binding&&c.subjectId===lock.equipmentId&&b.claims.scopes.some(s=>s.id===c.scopeId&&s.contextId===review.id&&s.roleId===p.roleId&&refs.some(ref=>ref.id===s.referenceId)));
  if(completeness.length!==1||!refs.every(ref=>evidenceClosure(completeness[0].dependencyIds).includes(ref.legalityClaimId)))return fail('Complete optimization population claim or legality dependencies missing');
  // The complete reviewed legal optimum is independent of normalization.
  const masters=new Set(refs.map(ref=>reviewedNativeReferenceMaster(ref,current.get(ref.legalityClaimId),b.sources.records,patch)));
  if(mode==='production'&&(masters.size!==1||masters.has(null)))return fail('Candidates lack a common reviewed native master');
  const evaluated=refs.map(ref=>{const metrics=new Map<string,number>(),rawEvidence=new Map<string,string[]>();const assessment=evaluate(ref.id,metrics,rawEvidence);return {ref,assessment,dps:metrics.get('sustained_dps')??null,evidenceIds:rawEvidence.get('sustained_dps')??[]};});
  const supported=evaluated.filter(x=>x.dps!==null);
  if(!supported.length)return fail('No fully reviewed candidate');
  const best=Math.max(...supported.map(x=>x.dps!));const winners=supported.filter(x=>x.dps===best);const winnerReferenceIds=winners.map(x=>x.ref.id);
  if(supported.length!==refs.length)return {...fail('Legal candidate mechanics or grade unresolved'),bestEvaluatedDps:best,winnerReferenceIds};
  const optimumEvidenceIds=evidenceClosure([...review.evidenceIds,...supported.flatMap(x=>x.evidenceIds)]);
  const optimum={...fail('Independent higher-is-better DPS benchmark unavailable'),bestEvaluatedDps:best,certifiedLegalOptimum:best,completeMechanics:true,optimumEvidenceIds,winnerReferenceIds};
  const benchmark=selectReviewedBenchmark(b,r,{category:'weapon',roleId:p.roleId,levelMin:p.levelMin,levelMax:p.levelMax,equipmentSlot:null,scenarioId:p.scenarioId,metric:'sustained_dps',methodologyId:p.methodologyId},asOf,patch,mode);
  if(!benchmark||benchmark.direction!=='higher')return optimum;
  if(refs.some(ref=>[benchmark.lowerReferenceId,benchmark.upperReferenceId].includes(ref.id)))return {...optimum,assessment:unknown('Optimization candidates overlap benchmark anchors')};
  if(mode==='production'){
   const anchors=b.benchmarks.references.filter(ref=>[benchmark.lowerReferenceId,benchmark.upperReferenceId].includes(ref.id));
   const anchorMasters=new Set([...masters,...anchors.map(ref=>reviewedNativeReferenceMaster(ref,current.get(ref.legalityClaimId),b.sources.records,patch))]);
   if(anchors.length!==2||anchorMasters.size!==1||anchorMasters.has(null))return {...optimum,assessment:unknown('Candidate and benchmark references lack a common reviewed native master')};
  }
  if(supported.some(x=>x.assessment.status!=='verified'||x.assessment.grade===null))return {...optimum,assessment:unknown('Legal optimum available; reviewed grade unresolved')};
  const evidenceIds=evidenceClosure([...optimumEvidenceIds,...supported.flatMap(x=>x.assessment.evidenceIds)]);
  const assessment={...winners[0].assessment,evidenceIds,sourceIds:ordered(evidenceIds.flatMap(id=>current.get(id)?.sourceIds??[])),assumptions:[...winners[0].assessment.assumptions,binding,'Reviewed complete legal ordinary-mod population; legendary roll locked']};
  return {...optimum,assessment,complete:true};
 }
 return {evaluate:(referenceId:string)=>evaluate(referenceId),compare,evaluateOwned,evaluateOptimized};
}
/** Actual coverage is calculated from emitted weapon results, never from claim frequency. */
export function weaponCoverage(items:readonly Item[],results:readonly IntelligenceV2[]){
 requireValid(items.length===results.length&&items.every(i=>i.category==='weapon')&&new Set(items.map(i=>i.id)).size===items.length,'Invalid weapon coverage input');
 const count=(fn:(v:IntelligenceV2)=>boolean)=>results.filter(fn).length;
 const blockers:Record<string,number>={};for(const v of results)for(const k of new Set(v.configuration.missingKnowledge))blockers[k]=(blockers[k]??0)+1;
 const grades=count(v=>v.configuration.grade!==null&&v.configuration.status==='verified'&&v.configuration.score!==null);
 const configs=items.map(resolveConfiguration);
 const distinctEffects=new Set(configs.flatMap(c=>c.effects.map(e=>e.effectId).filter(Boolean)));
 const observedFourth=items.reduce((n,i)=>n+i.effects.filter(e=>e.slot===4).length,0);
 const assessedFourth=items.reduce((n,i,j)=>n+(i.effects.filter(e=>e.slot===4).length===1&&results[j].effectContributions.some(x=>x.slot===4&&x.effectId===configs[j].effects.find(s=>s.slot===4)?.effectId)?1:0),0);
 return {records:items.length,matchedEquipment:configs.filter(c=>c.equipmentId!==null).length,distinctEquipment:new Set(configs.map(c=>c.equipmentId).filter(Boolean)).size,effectOccurrences:items.reduce((n,i)=>n+i.effects.length,0),matchedEffects:items.reduce((n,_item,i)=>n+configs[i].effects.filter(e=>e.effectId!==null).length,0),distinctEffects:distinctEffects.size,fourthStarOccurrences:observedFourth,fourthStarAssessments:assessedFourth,fourthStarSupportedContributions:results.reduce((n,v)=>n+v.effectContributions.filter(e=>e.slot===4&&e.marginalScoreRange!==null).length,0),definitiveConfigurationGrades:grades,provisionalRanges:count(v=>v.configuration.grade===null&&v.configuration.scoreRange!==null),baseGrades:count(v=>v.basePotential.grade!==null),coverage:items.length?grades/items.length:null,target:55,targetMet:items.length===61&&grades>=55,blockers};
}
