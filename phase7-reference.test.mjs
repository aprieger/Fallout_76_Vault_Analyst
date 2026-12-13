import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compareTenMm,crossCheckTenMm,observedDamageSensitivity} from './dist/weapon-reference.js';
import {applyNumericOperation} from './dist/mechanics.js';
const real=JSON.parse(readFileSync(new URL('./reports/phase7.3.4/reference-evidence.json',import.meta.url),'utf8'));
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
