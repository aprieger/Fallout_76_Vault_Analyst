import test from 'node:test';
import assert from 'node:assert/strict';
import {searchOrdinaryConfigurations,lockedWeaponKey,optimizedPopulationBinding} from '../dist/weapon-optimizer.js';
import {createSyntheticReferenceEvaluator,reviewedReferencePlanBinding} from '../dist/weapon-evaluation.js';
import {nativeConfigurationReviewBinding,matchesReviewedNativeReference} from '../dist/native-default-references.js';
import {cycleFixture,cases} from '../test-fixtures/phase7-weapons.mjs';
import {AS_OF,scope,claim,source,SYNTHETIC_PATCH} from '../test-fixtures/phase7-knowledge.mjs';
import {validateKnowledgeBundle} from '../dist/knowledge-claims.js';
const lock={equipmentId:'synthetic-unowned',level:50,variantId:null,intrinsicMechanicIds:[],effects:[1,2,3,4].map(slot=>({slot,effectId:`effect-${slot}`}))};
const option=(modId,extra={})=>({modId,requires:[],excludes:[],addsSlots:[],removesSlots:[],...extra});
const graph={rootSlots:['receiver','mag'],slots:[{id:'receiver',options:[option('normal',{addsSlots:['muzzle']}),option('short')]},{id:'mag',options:[option('standard'),option('large',{requires:['normal']})]},{id:'muzzle',options:[option(null),option('suppressor')]}]};
const cycle=(l,c)=>{assert.equal(lockedWeaponKey(l),lockedWeaponKey(lock));return {kind:'magazine',damagePerAttack:c.receiver==='normal'?100:120,attacksPerSecond:10,magazine:c.mag==='large'?20:10,reloadSeconds:2,startupSeconds:0};};
test('generic slot search handles children, prerequisites, empty slots and four locked effects',()=>{const r=searchOrdinaryConfigurations(lock,graph,()=>true,cycle);assert.equal(r.visited,5);assert.equal(r.bestEvaluatedDps,500);assert.equal(r.winners.length,2);assert.equal(r.completeWithinGraph,true);assert.equal(r.grade,null);assert.equal(r.productionEligible,false);assert.equal(lock.effects.length,4);});
test('unknown legality, unknown cycle and budget all block completeness',()=>{for(const r of [searchOrdinaryConfigurations(lock,graph,(_l,c)=>c.receiver==='short'?null:true,cycle),searchOrdinaryConfigurations(lock,graph,()=>true,(l,c)=>c.receiver==='short'?null:cycle(l,c)),searchOrdinaryConfigurations(lock,graph,()=>true,cycle,2)]){assert.equal(r.completeWithinGraph,false);assert.equal(r.grade,null);}assert.equal(searchOrdinaryConfigurations(lock,graph,()=>true,cycle,2).truncated,true);});
test('invalid dependency, invalid roll, duplicate mod and malformed verdict reject',()=>{const bad=structuredClone(graph);bad.slots[0].options[0].addsSlots=['receiver'];assert.throws(()=>searchOrdinaryConfigurations(lock,bad,()=>true,cycle));assert.throws(()=>lockedWeaponKey({...lock,effects:lock.effects.slice(1)}));const dup=structuredClone(graph);dup.slots[1].options[0].modId='normal';assert.throws(()=>searchOrdinaryConfigurations(lock,dup,()=>true,cycle));assert.throws(()=>searchOrdinaryConfigurations(lock,graph,()=>undefined,cycle));});
test('slot removal and illegal candidates never enter the maximum',()=>{const g=structuredClone(graph);g.rootSlots.push('muzzle');g.slots[0].options[0].addsSlots=[];g.slots[0].options[1].removesSlots=['muzzle'];const r=searchOrdinaryConfigurations(lock,g,(_l,c)=>c.mag==='large'?false:true,cycle);assert.equal(r.illegal,2);assert.equal(r.bestEvaluatedDps,400);assert.deepEqual(r.winners,[{receiver:'short',mag:'standard'}]);});
function fixture(){
 const f=cycleFixture(cases[0]),b=f.bundle,p=f.plan,ref=b.benchmarks.references.find(r=>r.id==='synthetic-reference-target');
 const original=b.claims.scopes.find(s=>s.referenceId===ref.id),model=b.mechanics.records[0];
 const other={...structuredClone(ref),id:'synthetic-reference-modified',installedModIds:['fo76:omod:00000001'],legalityClaimId:'synthetic-legal-modified'};
 const sc={...structuredClone(original),id:'synthetic-scope-modified',referenceId:other.id};b.claims.scopes.push(sc);b.benchmarks.references.push(other);
 const master='a'.repeat(64),native=source('synthetic-native','synthetic-native-lineage','https://example.invalid/native');Object.assign(native,{kind:'permitted_game_data',methodology:'native-reference-snapshot-v1:'+master});b.sources.records.push(native);
 const legal=claim(other.legalityClaimId,other.equipmentId,'configuration_legal',true,null,sc.id,{sourceIds:[native.id],lineageIds:[native.lineageId],rationale:nativeConfigurationReviewBinding(other,SYNTHETIC_PATCH,master)});b.claims.records.push(legal);
 // Both configurations intentionally exceed benchmark upper bound; selecting
 // by normalized grade would produce a false tie. Raw DPS must choose 1500.
 const plain=({reviewerId,reviewedAt,...c})=>c;
 const base=b.claims.records.find(c=>c.id==='synthetic-input-damage');base.value=240;model.claims.find(c=>c.id===base.id).value=240;
 const input=model.claims.map(c=>claim(c.id+'-modified',other.equipmentId,c.property,c.property==='damage'?300:c.value,c.unit,sc.id));b.claims.records.push(...input);
 b.mechanics.records.push({...structuredClone(model),revision:'synthetic-model-modified',scopeId:sc.id,claims:input.map(plain)});
 const binding=optimizedPopulationBinding(ref,[ref,other],SYNTHETIC_PATCH,reviewedReferencePlanBinding(p));
 const reviewId='synthetic-optimization-review',reviewScope=scope('synthetic-population-scope',ref.equipmentId,null,{referenceId:ref.id,contextId:reviewId,roleId:p.roleId});b.claims.scopes.push(reviewScope);
 b.claims.methodologies[0].properties.push('optimization_population_complete');
 const completeness=claim('synthetic-population-complete',ref.equipmentId,'optimization_population_complete',true,null,reviewScope.id,{rationale:binding,dependencyIds:[ref.legalityClaimId,other.legalityClaimId]});b.claims.records.push(completeness);
 b.scenarios.records.push({id:reviewId,status:'verified',purpose:'Synthetic complete graph review',assumptions:[binding],evidenceIds:[completeness.id],reviewerId:'synthetic-reviewer',reviewedAt:'2026-12-03T00:00:00Z'});
 return {...f,ref,other,reviewId,completeness,legal,native};
}
test('reviewed optimized path chooses raw DPS over clamped score without any owned configuration',()=>{const f=fixture(),e=createSyntheticReferenceEvaluator(f.bundle,f.registry,AS_OF,f.plan);const a=e.evaluateOptimized(f.ref,SYNTHETIC_PATCH,f.reviewId);assert.equal(a.complete,true);assert.equal(a.candidateCount,2);assert.equal(a.bestEvaluatedDps,1500);assert.deepEqual(a.winnerReferenceIds,[f.other.id]);assert.equal(a.assessment.grade,'S');assert.ok(a.assessment.evidenceIds.includes(f.completeness.id));assert.equal(e.evaluateOwned({equipmentId:f.ref.equipmentId,level:50,variantId:null,installedModIds:null,intrinsicMechanicIds:null,effects:[],fingerprint:null,unresolved:['installed_mods'],fireMode:null},SYNTHETIC_PATCH).grade,null);});
test('missing population review, partial dependency closure, different lock and stale patch abstain',()=>{const f=fixture(),e=createSyntheticReferenceEvaluator(f.bundle,f.registry,AS_OF,f.plan);for(const a of [e.evaluateOptimized(f.ref,SYNTHETIC_PATCH,'unknown'),e.evaluateOptimized({...f.ref,level:45},SYNTHETIC_PATCH,f.reviewId),e.evaluateOptimized(f.ref,'different',f.reviewId)])assert.equal(a.assessment.grade,null);f.completeness.dependencyIds.pop();const q=createSyntheticReferenceEvaluator(f.bundle,f.registry,AS_OF,f.plan).evaluateOptimized(f.ref,SYNTHETIC_PATCH,f.reviewId);assert.equal(q.assessment.grade,null);});
test('one unmodeled legal configuration blocks optimized grade even with a strong known winner',()=>{const f=fixture();f.bundle.mechanics.records.pop();const x=createSyntheticReferenceEvaluator(f.bundle,f.registry,AS_OF,f.plan).evaluateOptimized(f.ref,SYNTHETIC_PATCH,f.reviewId);assert.equal(x.bestEvaluatedDps,1200);assert.equal(x.complete,false);assert.equal(x.assessment.grade,null);});
test('native approval binds exact mods, roll, level and patch; synthetic evidence cannot satisfy real gate',()=>{const f=fixture();assert.equal(matchesReviewedNativeReference(f.other,f.legal,[f.native],SYNTHETIC_PATCH,true),true);assert.equal(matchesReviewedNativeReference(f.other,f.legal,[f.native],SYNTHETIC_PATCH),false);for(const r of [{...f.other,level:45},{...f.other,installedModIds:['fo76:omod:00000002']},{...f.other,effects:[{slot:1,effectId:'effect-other'}]}])assert.equal(matchesReviewedNativeReference(r,f.legal,[f.native],SYNTHETIC_PATCH,true),false);f.other.installedModIds=['unregistered-mod'];assert.throws(()=>validateKnowledgeBundle(f.bundle,f.registry,'synthetic'));});

test('population review binds actual ordinary modifications, not only reused IDs',()=>{const f=fixture(),prior=f.completeness.rationale;assert.notEqual(optimizedPopulationBinding(f.ref,[f.ref,{...f.other,installedModIds:['fo76:omod:00000002']}],SYNTHETIC_PATCH,reviewedReferencePlanBinding(f.plan)),prior);});

test('complete reviewed raw optimum survives absent benchmark without yielding a grade',()=>{
 const f=fixture();f.bundle.benchmarks.records=[];const r=createSyntheticReferenceEvaluator(f.bundle,f.registry,AS_OF,f.plan).evaluateOptimized(f.ref,SYNTHETIC_PATCH,f.reviewId);
 assert.equal(r.completeMechanics,true);assert.equal(r.certifiedLegalOptimum,1500);assert.equal(r.assessment.grade,null);assert.equal(r.complete,false);assert.ok(r.optimumEvidenceIds.includes(f.completeness.id));
});
