import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compareTenMm,crossCheckTenMm,observedDamageSensitivity} from '../dist/weapon-reference.js';
import {applyNumericOperation} from '../dist/mechanics.js';
const real=JSON.parse(readFileSync(new URL('../evidence/phase7.3.4/reference-evidence.json',import.meta.url),'utf8'));
test('real static reference capacity and candidate cycle agree with independent arithmetic',()=>{
 const r=compareTenMm(real);
 assert.equal(r.standard.capacity,12);assert.equal(r.quad.capacity,48);
 assert.equal(r.capacityIncreasePct,300);assert.equal(r.capacityIncrease,36);
 assert.deepEqual(r.reloadsFor48ShotsFromFull,{standard:3,quad:0});
 for(const c of [r.standard,r.quad]){
  const independent=real.damageCurvePoint/(real.attackDelaySeconds+real.reloadAnimationSeconds/c.capacity);
  assert.ok(Math.abs(independent-c.candidateCycleDamagePerSecond)<1e-9);
 }
 assert.equal(r.assessment.grade,null);assert.equal(r.assessment.score,null);
 assert.equal(r.assessment.scoreRange,null);assert.equal(r.productionEligible,false);
});
test('rejects a fabricated promotion or wrong source scope',()=>{
 for(const change of [{productionEligible:true},{grade:'A'},{status:'verified'},{version:'1.7.28.12'},
  {weapon:'00004823'},{sourceSha256:'0'.repeat(64)},{archiveOverrideStatus:'resolved'},{blockers:[]}])
  assert.throws(()=>compareTenMm({...real,...change}));
});
test('rejects invalid capacity, timing or unsupported projectile data',()=>{
 for(const change of [{capacity:0},{quadCapacity:96},{ammoPerShot:2},{projectiles:2},{rawAPCost:0},
  {attackDelaySeconds:0},{reloadAnimationSeconds:-1},{damageCurvePoint:NaN},{damageBonusMultiplier:2}])
  assert.throws(()=>compareTenMm({...real,...change}));
});
test('raw arithmetic helper retains original reviewed modifier operations',()=>{
 assert.equal(applyNumericOperation(12,'multiply',4),48);
 assert.equal(applyNumericOperation(12,'add',3),15);
 assert.equal(applyNumericOperation(12,'replace',3),3);
 assert.equal(applyNumericOperation(12,'cap_min',20),20);
 assert.equal(applyNumericOperation(12,'cap_max',3),3);
 assert.throws(()=>applyNumericOperation(12,'unknown',3));
});
test('no observed pair produces no configuration claim',()=>{
 const r=crossCheckTenMm([],real);
 assert.equal(r.records,0);assert.equal(r.capacityMatches,0);assert.equal(r.controlledPair,false);
});

test('observed damage sensitivity preserves unknown cause and grade; shared scalar cancels',()=>{
 const g=(group)=>({group,records:1,damage:{count:1,min:75.07499694824219,max:75.07499694824219}});
 const check={records:2,groups:[g('non-quad'),g('quad')],capacityMatches:2,apMatches:2,rateMatches:2};
 const r=observedDamageSensitivity(real,check);
 assert.ok(Math.abs(r.observedToCurveRatio-.975)<1e-7);
 assert.ok(Math.abs(r.candidateIncreasePct-r.curveCandidateIncreasePct)<1e-9);
 assert.equal(r.cause,null);assert.equal(r.grade,null);assert.equal(r.productionEligible,false);
 for(const c of [{records:3},{rateMatches:1},{groups:[g('non-quad'),{...g('quad'),damage:{min:70,max:70}}]}])
  assert.equal(observedDamageSensitivity(real,{...check,...c}),null);
});

import {comparePistolReferences} from '../dist/weapon-reference.js';
import {nativeDefaultModIds,matchesNativeDefault} from '../dist/native-default-references.js';
import {createReviewedReferenceEvaluator,reviewedReferencePlanBinding} from '../dist/weapon-evaluation.js';
import {loadRelease} from '../release-manifest.mjs';
import {validateRelease,knowledgeStatus} from '../knowledge-release.mjs';
import {fileURLToPath} from 'node:url';
import {fixture,registry,AS_OF} from '../test-fixtures/phase7-knowledge.mjs';
const actual736=JSON.parse(readFileSync(new URL('../test-fixtures/phase7.3.6/reference-result.json',import.meta.url),'utf8'));
const p736=actual736.evidence;
test('actual ESM-first six-reference pistol cohort computes independently checked damage, capacity and AP candidates',()=>{
 const r=comparePistolReferences(p736);assert.equal(r.calculatedReferences,6);assert.equal(r.quadCandidates,6);
 const expected=[[77,12,15,48],[66,12,11.7,48],[161,6,18,24],[194,6,22,24],[171,6,14.4,24],[218,6,28.8,24]];
 for(const [i,x] of r.references.entries()){
  const [damage,capacity,ap,quad]=expected[i];assert.equal(x.standard.nominalDamagePerAttack,damage);assert.equal(x.standard.capacity,capacity);assert.ok(Math.abs(x.standard.unroundedAPCostPerAttack-ap)<1e-6);assert.equal(x.quad.capacity,quad);
  assert.equal(x.standard.nominalDamagePerMagazine,damage*capacity);assert.equal(x.quad.nominalDamagePerMagazine,damage*quad);assert.ok(Math.abs(x.standard.nominalDamagePerAP-damage/ap)<1e-6);
  assert.equal(x.grade,null);if(i===0){assert.equal(x.standard.theoreticalCycleDamagePerSecond,compareTenMm(real).standard.candidateCycleDamagePerSecond);assert.equal(x.quad.theoreticalCycleDamagePerSecond,compareTenMm(real).quad.candidateCycleDamagePerSecond);}else{assert.equal(x.standard.theoreticalCycleDamagePerSecond,null);assert.equal(x.quad.theoreticalCycleDamagePerSecond,null);}
 }
 assert.equal(r.assessment.grade,null);assert.equal(r.assessment.score,null);assert.equal(r.productionEligible,false);
});
test('candidate endpoints are actual external references, not owned rows or approved benchmarks',()=>{
 const a=comparePistolReferences(p736).candidateAnchors;
 assert.deepEqual(a.map(x=>[x.metric,x.lower.value,x.upper.value]).slice(0,3),[['nominalDamagePerAttack',66,218],['capacity',6,12],['nominalDamagePerMagazine',792,1308]]);
 assert.ok(a.every(x=>x.status==='candidate-unreviewed'&&x.referenceCount===6));assert.equal(a[0].lower.equipmentId,'weapon:pipe-pistol');assert.equal(a[0].upper.equipmentId,'weapon:single-action-revolver');assert.equal(a[1].lowerTies.length,4);
 const missing=structuredClone(p736);missing.pistolReferences[1]={status:'blocked',equipmentId:'weapon:pipe-pistol',weapon:'00024F55',editorId:'PipeGun',reason:'missing dependency',productionEligible:false,grade:null};
 const b=comparePistolReferences(missing);assert.equal(b.calculatedReferences,5);assert.deepEqual(b.candidateAnchors,[]);assert.equal(b.assessment.grade,null);
});
test('pistol scope, unsupported timing and fake grade promotions fail closed',()=>{
 for(const mutate of [e=>e.pistolReferences.pop(),e=>e.pistolReferences[1].weapon='00004822',e=>e.pistolReferences[0].grade='S',e=>e.pistolReferences[0].productionEligible=true,e=>e.pistolReferences[1].timingModel='magazine',e=>e.pistolReferences[2].apModifier=-1,e=>e.pistolReferences[4].quadAttachEvidence.effectRecord='00000000',e=>e.pistolReferences[0].capacity=13,e=>e.pistolReferences[0].recordHashes[e.weapon]='bad']){
  const e=structuredClone(p736);mutate(e);assert.throws(()=>comparePistolReferences(e));
 }
 const noAttach=structuredClone(p736);noAttach.pistolReferences[2].quadAttachEvidence.matches=false;assert.equal(comparePistolReferences(noAttach).references[2].quad,null);
});
test('pinned native default reference IDs exactly match extracted root order; wrong patch/level/extra mod rejected',()=>{
 for(const e of p736.pistolReferences){const ids=nativeDefaultModIds(e.equipmentId,e.level,p736.version);assert.deepEqual(ids,e.defaultMods.map(x=>'fo76:omod:'+x));const r={equipmentId:e.equipmentId,level:e.level,variantId:null,installedModIds:ids,intrinsicMechanicIds:[]};assert.equal(matchesNativeDefault(r,p736.version),true);assert.equal(matchesNativeDefault({...r,installedModIds:[]},p736.version),false);assert.equal(matchesNativeDefault({...r,installedModIds:[...ids,'fo76:omod:00000000']},p736.version),false);assert.equal(matchesNativeDefault(r,'1.7.28.12'),false);assert.equal(nativeDefaultModIds(e.equipmentId,e.level+1,p736.version),null);}
});
test('actual candidate release validates, but pending claims and candidate endpoints cannot enter reviewed scorer',()=>{
 const release=loadRelease({dataDir:fileURLToPath(new URL('../data/release-candidates/7.3.6-esm-first/',import.meta.url))}),{bundle,knowledge}=validateRelease(release),reg={equipment:knowledge.catalog,effects:knowledge.legendary};
 const asOf='2026-12-13T03:43:00Z',s=knowledgeStatus(release,asOf);assert.equal(s.pendingCandidates,41);assert.equal(s.usableClaims,0);assert.equal(s.verifiedBenchmarks,0);assert.equal(s.productionScoringEnabled,false);assert.equal(s.productionScrapEnabled,false);
 const plan={scenarioId:'scenario:esm-first-pistol-defaults-v1',roleId:'general-ranged',methodologyId:'esm-first-default-pistol-static-v1',levelMin:45,levelMax:50,criteria:[{metric:'damage',weight:100,critical:true}],context:{}};
 const e=createReviewedReferenceEvaluator(bundle,reg,asOf,plan);const g=e.evaluate('reference:10mm-standard');assert.equal(g.grade,null);assert.equal(g.score,null);assert.ok(g.reasons.includes('Exact theoretical reference plan is not reviewed'));
 assert.notEqual(reviewedReferencePlanBinding(plan),reviewedReferencePlanBinding({...plan,context:{vats:true}}));
 assert.throws(()=>createReviewedReferenceEvaluator(fixture(),registry(),AS_OF,plan),/synthetic/);
 const fake=structuredClone(bundle);const candidate=fake.candidates.records.pop();fake.claims.records.push({...candidate,status:'verified',reviewStatus:'approved',reviewerId:'fake',reviewedAt:asOf,verifiedAt:asOf});assert.throws(()=>createReviewedReferenceEvaluator(fake,reg,asOf,plan));
});
